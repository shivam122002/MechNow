// Run only on a dedicated disposable, migrated local database. Writes synthetic fixtures.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import nextEnv from "@next/env";
import pg from "pg";
import { hashPassword } from "better-auth/crypto";
import { io } from "socket.io-client";
import { chromium } from "playwright";

const real=process.argv.includes("--real");
if(real) nextEnv.loadEnvConfig(process.cwd());
const database = process.env.TRANSLATION_TEST_DATABASE_URL;
assert.equal(new URL(database).hostname,"127.0.0.1");
assert.equal(new URL(database).port,"55487");
const origin="http://localhost:3457", password=crypto.randomUUID();
const env={...process.env,DATABASE_URL:database,BETTER_AUTH_URL:origin,BETTER_AUTH_SECRET:crypto.randomUUID(),
  TRANSLATION_ENABLED:"true",TRANSLATION_SERVICE_URL:"http://127.0.0.1:3459",
  TRANSLATION_SERVICE_API_KEY:crypto.randomUUID(),SOCKET_IO_PORT:"3458"};
if(real){
  env.TRANSLATION_SERVICE_URL=process.env.TEST_INFERENCE_URL || process.env.TRANSLATION_SERVICE_URL;
  assert.equal(new URL(env.TRANSLATION_SERVICE_URL).hostname,"127.0.0.1");
  env.TRANSLATION_SERVICE_API_KEY=process.env.TRANSLATION_SERVICE_API_KEY;
  assert.ok(env.TRANSLATION_SERVICE_API_KEY);
}
const db=new pg.Client({connectionString:database});
await db.connect();
let offline=true;
const mock=createServer(async(req,res)=>{
  if(offline || req.headers["x-api-key"]!==env.TRANSLATION_SERVICE_API_KEY){res.writeHead(503);res.end();return;}
  let body="";
  for await(const part of req) body+=part;
  const input=JSON.parse(body);
  res.end(JSON.stringify({...input,original_text:input.text,translated_text:"Fixture "+input.target_language,
    model:"it2-200m-v1",status:"success"}));
});
if(!real) mock.listen(3459,"127.0.0.1");
const start=(...args)=>spawn(process.execPath,args,{env,stdio:"inherit",windowsHide:true});
const app=start("node_modules/next/dist/bin/next","start","-H","localhost","-p","3457");
const relay=start("scripts/realtime-server.mjs");
let browser,socket;
try {
  for(let attempt=0;attempt<50;attempt++){
    if(await fetch(origin+"/api/health").catch(()=>null)) break;
    await delay(250);
  }
  browser=await chromium.launch({channel:"chrome"});
  async function account(role,language){
    const id=crypto.randomUUID(),email=id+"@example.org";
    await db.query("insert into auth_user(id,name,email,email_verified,role) values($1,$2,$3,true,$4)",[id,"Test",email,role]);
    await db.query("insert into auth_account(id,user_id,provider_id,account_id,password) values($1,$1,'credential',$1,$2)",[id,await hashPassword(password)]);
    await db.query("insert into profiles(id,state,online,data) values($1,$2,true,$3)",
      [id,role==="CUSTOMER"?"COMPLETE":"APPROVED",{business:"Test",services:"Repair",vehicles:"Car"}]);
    const page=await browser.newPage();
    page.setDefaultTimeout(20000);
    page.on("response",r=>{if(r.status()>=400) console.warn(role,r.status(),new URL(r.url()).pathname.split("/").slice(0,3).join("/"));});
    page.on("pageerror",error=>console.warn(role,"page error",error.name));
    page.on("console",line=>{if(line.type()==="error") console.warn(role,"console error",line.type());});
    const post=async(path,data,form=false)=>{
      const response=await page.request.post(origin+path,{headers:{origin},...(form?{form:data}:{data})});
      assert.ok(response.ok(),path+" "+response.status());
      return response.json();
    };
    await post("/api/auth/sign-in/email",{email,password});
    await post("/api/profile",{action:"language",language},true);
    await page.context().clearCookies();
    await post("/api/auth/sign-in/email",{email,password});
    await page.goto(origin+"/"+role.toLowerCase()+"/profile");
    const select=page.locator("select[name=language]");
    await select.waitFor({timeout:7000});
    for(const width of [375,768,1440]){
      await page.setViewportSize({width,height:900});
      assert.equal(await select.inputValue(),language);
      const box=await select.boundingBox();
      assert.ok(box.x>=0 && box.x+box.width<=width);
    }
    console.log(role,"preference persisted and selector fits");
    return {page,id,post};
  }
  const c=await account("CUSTOMER","eng_Latn");
  await delay(12000); // Respect Better Auth's shared localhost login budget.
  const m=await account("MECHANIC","hin_Deva");
  const vehicle=(await db.query("insert into vehicles(owner,registration,model,type) values($1,$2,'Test','Car') returning id",[c.id,crypto.randomUUID()])).rows[0].id;
  await db.query("insert into service_categories(name) values('Repair') on conflict do nothing");
  const {id}=await c.post("/api/customer",{action:"book",id:vehicle,mechanic:m.id,service:"Repair",problem:real?"Hii,Please come fast its and urgent requirements":"Car stopped",address:"Test street"},true);
  const path="/api/bookings/"+id;
  async function check(actor,data,status){
    for(let i=0;i<80;i++){
      const result=await actor.post(path+"/translation",data);
      if(result.status!=="processing"){assert.equal(result.status,status);return result;}
      await delay(200);
    }
    assert.fail("translation timeout");
  }
  if(!real){
  await check(m,{},"failed");
  console.log("booking delivered during outage");
  }
  await db.query("update bookings set status='ACCEPTED' where id=$1",[id]);
  const cookie=(await m.page.context().cookies()).map(c=>c.name+"="+c.value).join("; ");
  socket=io("http://127.0.0.1:3458",{extraHeaders:{cookie,origin},autoConnect:false,reconnection:false});
  async function join(){
    await new Promise((resolve,reject)=>{
      socket.once("connect_error",reject);
      socket.once("connect",resolve);
      socket.connect();
    });
    assert.equal((await socket.timeout(3000).emitWithAck("booking:join",id)).ok,true);
  }
  await join();
  if(real){
    const health=await (await fetch(env.TRANSLATION_SERVICE_URL+"/health")).json();
    const reverse=!health.model_errors?.["indic-en"];
    await m.page.goto(origin+"/mechanic/active");
    const toggle=async (root,original)=>{
      await root.getByRole("button",{name:"View original"}).first().click();
      await root.getByText(original,{exact:false}).first().waitFor();
      await root.getByRole("button",{name:"View translation"}).first().click();
    };
    await toggle(m.page,"Hii,Please");
    console.log("real booking toggle passed");
    await m.page.getByRole("button",{name:"Customer messages"}).first().click();
    await c.page.goto(origin+"/customer/bookings/"+id);
    const log=p=>p.getByRole("log",{name:"Booking messages"}).first();
    async function send(page,text){
      await page.getByLabel("Booking message",{exact:true}).first().fill(text);
      await page.getByRole("button",{name:"Send message"}).first().click();
      await log(page).getByText(text,{exact:false}).first().waitFor();
    }
    const event=new Promise(resolve=>socket.once("booking:message",resolve));
    await send(c.page,"Please come fast.");
    const received=await Promise.race([event,delay(8000).then(()=>null)]);
    assert.equal(received?.body,"Please come fast.");
    await log(m.page).scrollIntoViewIfNeeded();
    await toggle(log(m.page),"Please come fast.");
    console.log("real Hindi chat and socket delivery passed");
    await m.post("/api/profile",{action:"language",language:"mar_Deva"},true);
    await log(m.page).getByText(/लवकर/).first().waitFor();
    console.log("real Marathi historical translation passed");
    socket.disconnect();await join();
    for(const text of ["Aa rha hu raste me hi hu","मैं रास्ते में आ रहा हूँ।","मी वाटेत आहे."]){
      await send(m.page,text);
      await log(c.page).scrollIntoViewIfNeeded();
      const last=log(c.page).locator("time").last();
      await log(c.page).getByText(text,{exact:false}).first().waitFor({timeout:3000}).catch(()=>{});
      const bubble=last.locator("..");
      if(reverse) await toggle(bubble,text);
      else await bubble.getByText("Translation unavailable.",{exact:false}).waitFor();
    }
    console.log("reverse",reverse?"real translation toggles passed":"unavailable fallback only");
    const records=await db.query("select source,target,status from content_translations where message in (select id from booking_messages where booking=$1) order by id",[id]);
    console.log(records.rows);
    assert.deepEqual(records.rows.map(row=>row.source),["eng_Latn","eng_Latn","hin_Deva","hin_Deva","mar_Deva"]);
    const history=await (await m.page.request.get(origin+path+"/messages")).json();
    assert.equal(history.messages.length,4);
    assert.equal(history.messages[0].body,"Please come fast.");
    assert.equal(history.messages[1].body,"Aa rha hu raste me hi hu");
  }else{
  const event=new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error("no event")),7000);
    socket.once("booking:message",row=>{clearTimeout(timer);resolve(row);});
  });
  const sent=await c.post(path+"/messages",{body:"Hello",clientId:crypto.randomUUID()});
  assert.equal((await event).id,sent.id);
  await check(m,{message:sent.id},"failed");
  console.log("original chat delivered via Socket.IO during outage");
  offline=false;
  await delay(3200);
  await check(m,{retry:true},"completed");
  await check(m,{message:sent.id,retry:true},"completed");
  await m.page.goto(origin+"/mechanic/bookings/"+id);
  await m.page.getByText("Fixture hin_Deva",{exact:false}).first().waitFor({timeout:8000});
  await m.page.getByRole("button",{name:"View original"}).first().click();
  await m.page.getByText("Car stopped",{exact:false}).first().waitFor({timeout:5000});
  console.log("mechanic problem translation toggle passed");
  socket.disconnect();
  await join();
  const history=await (await m.page.request.get(origin+path+"/messages")).json();
  assert.equal(history.messages.length,1);
  assert.equal(history.messages[0].body,"Hello");
  await check(m,{message:sent.id},"completed");
  const reply=await m.post(path+"/messages",{body:"ಬನ್ನಿ",clientId:crypto.randomUUID()});
  assert.equal((await check(c,{message:reply.id},"completed")).target,"eng_Latn");
  await c.page.goto(origin+"/customer/bookings/"+id);
  await c.page.getByText("ಬನ್ನಿ",{exact:false}).or(c.page.getByText("Fixture eng_Latn",{exact:false})).first().waitFor({timeout:10000});
  await c.page.getByRole("log",{name:"Booking messages"}).scrollIntoViewIfNeeded({timeout:8000});
  const toggle=c.page.getByRole("button",{name:"View original"}).first();
  await toggle.click({timeout:8000});
  await c.page.getByText("ಬನ್ನಿ",{exact:false}).first().waitFor({timeout:5000});
  await c.page.getByRole("button",{name:"View translation"}).first().click();
  console.log("reconnect, reverse reply, original toggle passed with fixture translations");
  }
} finally {
  socket?.disconnect();
  await browser?.close();
  app.kill();relay.kill();if(!real) mock.close();await db.end();
}
