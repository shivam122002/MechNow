import { after as afterResponse } from "next/server";
import { warmTranslation } from "@/server/translations";
import { enabled } from "@/server/translation-provider";
import { and, asc, desc, eq, gt, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { bookings, messages, profiles } from "@/db/schema";
import { current } from "./profile";
import { runOperation } from "./operation";

const writable = new Set(["ACCEPTED","ON_THE_WAY","ARRIVED","ESTIMATE_PENDING",
  "ESTIMATE_APPROVED","SERVICE_IN_PROGRESS"]);
const payload = z.strictObject({
  clientId: z.uuid(),
  body: z.string().trim().min(1).max(1000)
    .refine(text => !Array.from(text).some(c => c.charCodeAt(0)<32 && !"\n\r\t".includes(c))),
});
const cursor = z.string().regex(/^\d{1,10}$/).transform(Number).pipe(z.number().int().max(2147483647));
const params = z.strictObject({before:cursor.optional(), after:cursor.optional()})
  .refine(q => q.before === undefined || q.after === undefined);
const fail = (status:number,error:string) => Response.json({error},{status});
const unavailable = () => fail(404,"Conversation unavailable.");

export function conversation(request:Request, booking:string) {
  return runOperation(async ()=>{
    const actor = await current();
    if (!actor) return fail(401,"Sign in to view messages.");
    if (actor.role !== "CUSTOMER" && actor.role !== "MECHANIC") return unavailable();
    if (!z.uuid().safeParse(booking).success) return unavailable();
    const url = new URL(request.url);
    const writing = request.method === "POST";
    if (writing && request.headers.get("origin") !== url.origin) return fail(403,"Access denied.");
    if (writing && Number(request.headers.get("content-length")) > 8192)
      return fail(413,"Message too large.");
    const message = writing ? payload.safeParse(await request.json().catch(()=>null)) : null;
    if (message && !message.success) return fail(400,"Enter a message of 1 to 1,000 characters.");
    const query = params.safeParse(Object.fromEntries(url.searchParams));
    if (!query.success) return fail(400,"Invalid message cursor.");
    const {before,after} = query.data;
    const participant = actor.role === "CUSTOMER" ? bookings.owner : bookings.mechanic;

    return getDatabase().transaction(async tx=>{
      // Keep assignment and booking status stable until the read or insert finishes.
      const [job] = await tx.select({status:bookings.status, state:profiles.state,
        language:sql<string>`(select preferred_language from profiles where id=${actor.id})`})
        .from(bookings).innerJoin(profiles,eq(profiles.id,bookings.mechanic))
        .where(and(eq(bookings.id,booking),eq(participant,actor.id)))
        .for(writing ? "update" : "share");
      if (!job || (actor.role === "MECHANIC" && job.state !== "APPROVED")) return unavailable();
      const canSend = writable.has(job.status) && job.state === "APPROVED";
      const fields = {id:messages.id,body:messages.body,created:messages.created,
        mine:sql<boolean>`${messages.sender} = ${actor.id}`};
      if (!message) {
        const rows = await tx.select(fields).from(messages).where(and(
          eq(messages.booking,booking),
          before === undefined ? undefined : lt(messages.id,before),
          after === undefined ? undefined : gt(messages.id,after),
        )).orderBy(after === undefined ? desc(messages.id) : asc(messages.id)).limit(51);
        const page = rows.slice(0,50);
        return Response.json({canSend,language:job.language,more:rows.length>50,messages:after === undefined ? page.reverse() : page},
          {headers:{"Cache-Control":"private, no-store"}});
      }
      const {clientId,body} = message.data;
      const [existing] = await tx.select(fields).from(messages).where(and(
        eq(messages.booking,booking),eq(messages.sender,actor.id),eq(messages.clientId,clientId)));
      if (existing) return existing.body === body ? Response.json(existing) : fail(409,"Retry content changed.");
      if (!canSend) return fail(409,"Messaging is available only during active service.");
      // Serialize the per-sender budget across bookings and application workers.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext('booking_messages'),hashtext(${actor.id}))`);
      const recent = await tx.select({id:messages.id}).from(messages).where(and(
        eq(messages.sender,actor.id),gt(messages.created,sql`now() - interval '1 minute'`))).limit(15);
      if (recent.length >= 15) return fail(429,"Too many messages. Wait a minute before retrying.");
      const [sent] = await tx.insert(messages).values({
        booking,sender:actor.id,clientId,body,bodyLanguage:job.language,created:sql`clock_timestamp()`,
      }).returning(fields);
      if(enabled()) afterResponse(()=>warmTranslation({booking,message:sent.id},actor));
      return Response.json(sent,{status:201});
    });
  });
}
