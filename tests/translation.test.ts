// @vitest-environment node
import {it,expect,vi,afterEach} from "vitest";
import {isLanguage,sourceLanguage} from "@/lib/languages";
import {provider} from "@/server/translation-provider";

afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
it("validates language settings and detects supported scripts",()=>{
  expect(isLanguage("constructor")).toBe(false);
  expect(isLanguage("hin_Deva")).toBe(true);
  expect(sourceLanguage("लवकर या","mar_Deva")).toBe("mar_Deva");
  expect(sourceLanguage("जल्दी")).toBe("hin_Deva");
  expect(sourceLanguage("ಬನ್ನಿ")).toBe("kan_Knda");
  expect(sourceLanguage("வணக்கம்")).toBe("tam_Taml");
  expect(sourceLanguage("मी वाटेत आहे.","eng_Latn")).toBe("mar_Deva");
  expect(sourceLanguage("मैं रास्ते में आ रहा हूँ।","mar_Deva")).toBe("hin_Deva");
  expect(sourceLanguage("Aa rha hu raste me hi hu","eng_Latn")).toBe("hin_Deva");
  expect(sourceLanguage("Please come fast.","hin_Deva")).toBe("eng_Latn");
  expect(sourceLanguage("help","tam_Taml")).toBe("eng_Latn");
});
it("validates model responses and rejects outages",async()=>{
  vi.stubEnv("TRANSLATION_SERVICE_URL","http://127.0.0.1:8000");
  vi.stubEnv("TRANSLATION_SERVICE_API_KEY","fixture");
  const call=vi.fn().mockResolvedValueOnce(Response.json({status:"success",original_text:"help",
    translated_text:"fixture",model:provider.version,source_language:"eng_Latn",target_language:"hin_Deva"}))
    .mockResolvedValueOnce(Response.json({status:"success"})).mockResolvedValueOnce(new Response(null,{status:503}));
  vi.stubGlobal("fetch",call);
  const run=()=>provider.translate("help","eng_Latn","hin_Deva");
  await expect(run()).resolves.toBe("fixture");
  await expect(run()).rejects.toThrow();
  await expect(run()).rejects.toThrow();
});

it.skipIf(!process.env.TRANSLATION_TEST_DATABASE_URL)("persists preferences, isolates participants and reuses translations",async()=>{
  const url=process.env.TRANSLATION_TEST_DATABASE_URL!;
  expect(new URL(url).hostname).toBe("127.0.0.1");
  expect(new URL(url).port).toBe("55487");
  vi.stubEnv("DATABASE_URL",url);
  vi.stubEnv("TRANSLATION_ENABLED","true");
  const {getDatabase}=await import("@/db");
  const {resolveTranslation}=await import("@/server/translations");
  const {profiles,bookings,user,messages}=await import("@/db/schema");
  const {eq}=await import("drizzle-orm");
  const db=getDatabase();
  const c={id:crypto.randomUUID(),role:"CUSTOMER" as const}, m={id:crypto.randomUUID(),role:"MECHANIC" as const};
  await db.insert(user).values([c,m].map(a=>({...a,name:"Test",email:a.id+"@example.invalid"})));
  await db.insert(profiles).values([{id:c.id,state:"COMPLETE"},{id:m.id,state:"APPROVED",preferredLanguage:"hin_Deva"}]);
  const [job]=await db.insert(bookings).values({owner:c.id,mechanic:m.id,registration:"fixture",business:"Test",
    service:"Repair",address:"Test",problem:"Help"}).returning();
  const subject={booking:job.id};
  const engine={version:"test",translate:vi.fn(async()=>"fixture")};
  const read=()=>resolveTranslation(subject,m,"read",engine);
  expect(await resolveTranslation(subject,c,"read",engine)).toBeNull();
  expect(await resolveTranslation(subject,{...m,id:"other"},"read",engine)).toBeNull();
  await Promise.all([read(),read(),read()]);
  expect(await read()).toMatchObject({status:"completed",target:"hin_Deva"});
  expect(engine.translate).toHaveBeenCalledTimes(1);
  await db.update(profiles).set({preferredLanguage:"mar_Deva"}).where(eq(profiles.id,m.id));
  expect(await read()).toMatchObject({target:"mar_Deva"});
  for(const [body,sender,recipient,source] of [["ಬನ್ನಿ",m,c,"kan_Knda"],["வணக்கம்",m,c,"tam_Taml"],["Hello",c,m,"eng_Latn"]] as const){
    const [msg]=await db.insert(messages).values({...subject,sender:sender.id,body,clientId:crypto.randomUUID()}).returning();
    const item={...subject,message:msg.id};
    engine.translate.mockRejectedValueOnce(new Error("offline"));
    expect(await resolveTranslation(item,sender,"warm",engine)).toMatchObject({status:"failed"});
    await db.$client.query("update content_translations set updated=now()-interval '5 seconds' where message=$1",[msg.id]);
    expect(await resolveTranslation(item,recipient,"retry",engine)).toMatchObject({source,status:"completed"});
    expect(await resolveTranslation(item,recipient,"read",engine)).toMatchObject({source,status:"completed"});
    expect((await db.select().from(messages).where(eq(messages.id,msg.id)))[0].body).toBe(body);
  }
  await db.$client.end();
},20000);
