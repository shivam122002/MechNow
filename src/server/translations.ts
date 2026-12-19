import {requestId as correlationId} from "./errors";
import {and, eq, sql} from "drizzle-orm";
import {getDatabase} from "@/db";
import {bookings, messages, profiles, translations as t} from "@/db/schema";
import {isLanguage, sourceLanguage} from "@/lib/languages";
import {enabled, TranslationError, provider, type TranslationService} from "./translation-provider";

type Subject = {booking:string; message?:number};
type Actor = {id:string; role:string};

export async function resolveTranslation(subject:Subject, actor:Actor, mode:"read"|"retry"|"warm",
  engine:TranslationService=provider) {
  if(!enabled()) return {status:"original"};
  const start=Date.now(),requestId=correlationId();
  const trace={requestId,timestamp:new Date().toISOString(),correlationId:requestId,module:"translation",environment:process.env.NODE_ENV,modelVersion:engine.version,mode};
  const log=(status:string,source?:string,target?:string,errorCategory?:string)=>{
    const entry={...trace,source,target,status,durationMs:Date.now()-start,errorCategory:errorCategory??null};
    if(errorCategory) console.warn("translation",entry);
    else console.info("translation",entry);
  };
  let source:string|undefined,target:string|undefined;
  try {
    const db=getDatabase();
    const [job]=await db.select({owner:bookings.owner,mechanic:bookings.mechanic,
      problem:bookings.problem,language:bookings.problemLanguage,state:profiles.state})
      .from(bookings).innerJoin(profiles,eq(profiles.id,bookings.mechanic))
      .where(eq(bookings.id,subject.booking));
    if(!job || job.state!=="APPROVED" ||
      !(actor.role==="CUSTOMER" && actor.id===job.owner || actor.role==="MECHANIC" && actor.id===job.mechanic)) return null;
    let sender=job.owner, text=job.problem, hint=job.language;
    if(subject.message!==undefined){
      const [row]=await db.select().from(messages).where(and(eq(messages.booking,subject.booking),
        eq(messages.id,subject.message)));
      if(!row || ![job.owner,job.mechanic].includes(row.sender)) return null;
      sender=row.sender; text=row.body; hint=row.bodyLanguage;
    }
    const recipient=sender===job.owner ? job.mechanic : job.owner;
    if(actor.id!==(mode==="warm"?sender:recipient)) return null;
    const [profile]=await db.select({target:profiles.preferredLanguage}).from(profiles).where(eq(profiles.id,recipient));
    target=profile?.target;
    const detected=sourceLanguage(text,hint);
    source=detected;
    if(!isLanguage(target)){
      log("failed",source,undefined,"invalid_target");
      return {status:"failed"};
    }
    if(source===target || !/\p{L}/u.test(text)){
      log("original",source,target);
      return {status:"original"};
    }

    const version=engine.version, attempt=crypto.randomUUID();
    const key=subject.message ? {message:subject.message} : {booking:subject.booking};
    const column=subject.message ? t.message : t.booking;
    const where=and(subject.message ? eq(t.message,subject.message):eq(t.booking,subject.booking),
      eq(t.target,target),eq(t.version,version));
    // Claim atomically. No locks are held during the HTTP call. Old attempts cannot overwrite a retry.
    const [existing]=await db.select().from(t).where(where);
    if(existing?.status==="completed" && existing.source===source){
      log("cached",source,target);
      return {status:"completed",source,target,result:existing.result};
    }
    if(existing?.status==="failed" && mode!=="retry" && Date.now()-existing.updated.getTime()<60000){
      log("failed",source,target,"retry_cooldown");
      return {status:"failed"};
    }
    const [claim]=await db.insert(t).values({...key,source,target,version,status:"processing",attempt})
      .onConflictDoUpdate({target:[column,t.target,t.version],
        set:{attempt,source,result:null,status:"processing",updated:sql`now()`},
        setWhere:sql`(${t.status}='processing' and ${t.updated}<now()-interval '25 seconds')
          or (${t.status}='completed' and ${t.source}<>${source})
          or (${t.status}='failed' and ${t.updated}<now()-interval '3 seconds'
            and (${mode==="retry"} or ${t.updated}<now()-interval '60 seconds'))`})
      .returning({id:t.id});
    if(!claim) return {status:existing?.status==="failed"?"failed":"processing"};
    let errorCategory:string|undefined;
    const result=await engine.translate(text,detected,target,requestId).catch((error:unknown)=>{
      errorCategory=error instanceof TranslationError?error.message:
        error instanceof Error && error.name==="TimeoutError"?"timeout":"provider_unavailable";
      return null;
    });
    const status=result?"completed":"failed";
    const saved=await db.update(t).set({result,status,updated:sql`now()`})
      .where(and(eq(t.id,claim.id),eq(t.attempt,attempt))).returning({id:t.id});
    log(saved.length?status:"superseded",source,target,errorCategory);
    return saved.length ? {status,source,target,result} : {status:"processing"};
  } catch {
    log("failed",source,target,"database");
    return {status:"failed"};
  }
}

export async function warmTranslation(subject:Subject, actor:Actor){
  await resolveTranslation(subject,actor,"warm");
}
