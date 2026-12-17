// Run after the production build with node --env-file=.env.local scripts/check-public-profile.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { hashPassword } from "better-auth/crypto";
import { chromium } from "playwright";
import pg from "pg";

const url = new URL(process.env.DATABASE_URL);
assert.ok(["localhost","127.0.0.1"].includes(url.hostname));
const schema = "mechnow_public_" + randomUUID().replaceAll("-","");
url.searchParams.set("options","-c search_path="+schema);
const client = new pg.Client({connectionString:url.href});
const password = randomUUID();
const phase2=process.argv.includes("--phase2");
const port=phase2?"3199":process.argv.includes("--wave3")?"3000":"3197";
const origin = "http://localhost:"+port;
let created = false, server, browser, mail;
await client.connect();
try {
  await client.query("create schema "+schema);
  created = true;
  assert.equal((await client.query("select current_schema() s")).rows[0].s,schema);
  for(const file of ["0000_long_whirlwind","0001_sweet_blizzard","0002_goofy_white_queen","0003_strange_killraven","0004_noisy_korath","0005_mushy_lady_bullseye","0006_booking_messages","0007_booking_location_schedule","0008_icy_steve_rogers","0009_previous_hairball","0010_loving_jasper_sitwell","0011_crazy_sabretooth"]) {
    const sql = await readFile("drizzle/migrations/"+file+".sql","utf8");
    await client.query(sql.replaceAll('"public".',schema+"."));
  }
  await client.query(`insert into auth_user(id,name,email,email_verified,role) values
    ('driver','Driver','driver@example.invalid',true,'CUSTOMER'),
    ('shop','PrivateOwner','owner@example.invalid',true,'MECHANIC'),
    ('pending','Pending','pending@example.invalid',true,'MECHANIC')`);
  await client.query("insert into auth_account(id,user_id,account_id,provider_id,password) values ('login','driver','driver','credential',$1)",[await hashPassword(password)]);
  await client.query(`insert into profiles(id,state,online,data,offers,files) values
    ('driver','COMPLETE',false,'{"address":"PrivateCustomer","location":"Pune"}',null,'{}'),
    ('pending','PENDING_VERIFICATION',true,'{}',null,'{}'),
    ('shop','APPROVED',true,$1,$2,'{"identity":"PrivateDocument"}')`,[
      {business:"Test Motors",location:"Pune",radius:"15",point:"18.55677,73.99811",address:"PrivateWorkshop",vehicles:"Car",services:"Oil Change"},
      JSON.stringify([{name:"Oil Change",types:["Car"],price:"450",description:""}]),
    ]);
  await client.query("insert into vehicles(owner,registration,type,model) values ('driver','TEST001','Car','Test')");
  if(phase2)mail=await (await import("./phase2-mail.mjs")).captureMail();
  server = spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","localhost","-p",port],{
    windowsHide:true,stdio:["ignore","pipe","inherit"],
    env:{...process.env,...mail?.env,DATABASE_URL:url.href,BETTER_AUTH_URL:origin,BETTER_AUTH_SECRET:randomUUID()+randomUUID()},
  });
  await new Promise((resolve,reject)=>{
    const timer = setTimeout(()=>reject(new Error("Server timeout")),15000);
    server.stdout.on("data",chunk=>{if(String(chunk).includes("Ready")){clearTimeout(timer);resolve();}});
    server.once("exit",()=>{clearTimeout(timer);reject(new Error("Server exited"));});
  });
  if(mail){await mail.verify(origin)}else{
  browser = await chromium.launch({channel:"msedge"});
  if(process.argv.includes("--setup")){
    const {checkSetup}=await import("./check-setup.mjs");
    await checkSetup({browser,client,origin,password});
  } else if(process.argv.includes("--wave3")){
    const {checkPortals}=await import("./check-portals.mjs");
    await checkPortals({browser,client,origin,password});
  } else {
  const page = await browser.newPage();
  const workerErrors = [];
  page.on("console", msg=>{
    if(msg.text().includes("Worker failed to load")) workerErrors.push(msg.text());
  });
  page.setDefaultTimeout(8000);
  await page.route("**/api/geocoding**",route=>route.fulfill({json:{results:[{formattedAddress:"Fixture area"}]}}));
  const profile = origin+"/mechanics/shop";
  for(const path of ["/find-mechanic","/mechanics/shop"]) {
    const response = await page.request.get(origin+path);
    assert.equal(response.status(),200);
    assert.doesNotMatch(await response.text(),/PrivateOwner|PrivateCustomer|PrivateWorkshop|PrivateDocument|18\.55677|owner@example/);
  }
  for(const id of ["pending","missing","driver"])
    assert.equal((await page.request.get(origin+"/mechanics/"+id)).status(),404);
  await page.goto(origin+"/find-mechanic");
  for(const width of [375,768,1024,1440]){
    await page.setViewportSize({width,height:850});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(width<1024) await page.getByRole("button",{name:"Map",exact:true}).click();
    await page.getByRole("button",{name:"Show Test Motors",exact:true}).click();
    await page.getByText("View Profile",{exact:true}).waitFor();
  }
  console.log("Directory widths and marker navigation passed");
  await page.getByText("View Profile",{exact:true}).click();
  await page.waitForURL(profile);
  await page.getByRole("heading",{name:"Test Motors"}).waitFor();
  assert.match(await page.locator("main").innerText(),/₹450/);
  assert.match(await page.locator("main").innerText(),/No ratings yet/);
  await client.query(`with jobs as (
    insert into bookings(owner,mechanic,registration,business,service,address,problem,status)
    select 'driver','shop','TEST001','Test Motors','Oil Change','PrivateCustomer',issue,'PAYMENT_COMPLETED'
    from (values ('visible'), ('hidden')) as fixture(issue) returning id,problem
  ) insert into reviews(booking,rating,moderation,comment)
    select id,case when problem='visible' then 4 else 1 end,upper(problem),'PrivateComment' from jobs`);
  await page.reload();
  assert.match(await page.locator("main").innerText(),/4\.0 \/ 5 · 1 review/);
  assert.doesNotMatch(await (await page.request.get(profile)).text(),/PrivateComment|PrivateCustomer/);
  for(const width of [375,768,1440]){
    await page.setViewportSize({width,height:850});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  console.log("Public privacy, eligibility, directory navigation and widths passed");
  await page.getByText("Book Now",{exact:true}).click();
  await page.waitForURL("**/login?next=*");
  const target = "/customer/find?mechanic=shop";
  assert.equal(new URL(page.url()).searchParams.get("next"),target);
  await page.fill("[name=email]","driver@example.invalid");
  await page.fill("[name=password]",password);
  await page.getByRole("button",{name:"Log in",exact:true}).click();
  await page.waitForURL(origin+target);
  await page.getByText("Review Request",{exact:true}).waitFor();
  assert.equal(await page.locator("input[name=mechanic]").inputValue(),"shop");
  await page.goto(profile);
  await page.getByText("Book Now",{exact:true}).click();
  await page.waitForURL(origin+target);
  await page.getByText("Review Request",{exact:true}).waitFor();
  console.log("Better Auth login return and authenticated booking navigation passed");
  await page.context().grantPermissions(["geolocation"],{origin});
  await page.context().setGeolocation({latitude:18.55677,longitude:73.99811});
  await page.route("https://tile.openstreetmap.org/**",route=>route.fulfill({
    contentType:"image/png",headers:{"Access-Control-Allow-Origin":"*"},
    body:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64"),
  }));
  const originalViewport = page.viewportSize();
  for(const mode of ["gps","pin","scheduled"]){
    await page.setViewportSize({width:mode==="pin"?768:375,height:812});
    await page.goto(origin+target);
    const form = page.locator("form").filter({has:page.getByRole("button",{name:"Review Request"})});
    await form.getByLabel("Service street / landmark address",{exact:true}).fill("Test gate "+mode);
    await form.getByLabel("Problem").fill("Oil warning "+mode);
    if(mode==="gps"){
      await form.getByRole("button",{name:"Use current location"}).click();
    } else {
      await form.getByText("Choose on map").click();
      const canvas = form.locator("canvas");
      await canvas.waitFor();
      const bounds = await canvas.boundingBox();
      await canvas.click({position:{x:bounds.width/2+20,y:bounds.height/2+15}});
    }
    await form.getByText("Fixture area",{exact:true}).waitFor();
    await form.locator("#booking-service-address").fill("Test gate "+mode);
    await form.getByLabel("Confirm GPS pin matches address").check();
    if(mode!=="gps"){
      assert.deepEqual(workerErrors,[]);
      const worker = page.workers().find(w=>w.url().includes("maplibre-gl-worker"));
      assert.ok(worker,"MapLibre worker missing");
      assert.ok(await worker.evaluate(()=>Boolean(self.worker)),"MapLibre worker failed to initialize");
    }
    const pin = await form.locator('[name="servicePoint"]').inputValue();
    if(mode==="gps") assert.equal(pin,"18.556770,73.998110");
    else assert.notEqual(pin,"18.556770,73.998110");
    if(mode==="scheduled"){
      await form.getByLabel("Scheduled",{exact:true}).check();
      await form.locator('[name="scheduledAt"]').fill("2099-11-01T13:30");
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),mode+" overflow");
    const result = page.waitForResponse(r=>r.url()===origin+"/api/customer");
    await form.getByRole("button",{name:"Review Request"}).click();
    await page.getByRole("button",{name:"Send Booking Request"}).click();
    const res = await result;
    assert.equal(res.status(),200,await res.text());
    await page.waitForURL("**/customer/bookings/*?saved=book");
    const row = (await client.query("select * from bookings where problem=$1",["Oil warning "+mode])).rows[0];
    assert.equal(row.service_point,pin);
    assert.equal(row.address,"Test gate "+mode);
    assert.equal(row.scheduled_at?.toISOString() ?? null,mode==="scheduled"?"2099-11-01T08:00:00.000Z":null);
    await client.query("update bookings set status='CANCELLED' where id=$1",[row.id]);
  }
  await page.goto(origin+target);
  const bookingForm = page.locator("form").filter({has:page.getByRole("button",{name:"Review Request"})});
  for(const [code,message] of [[1,"permission denied"],[2,"unavailable"],[3,"timed out"]]){
    await page.evaluate(code=>Object.defineProperty(navigator,"geolocation",{
      configurable:true,value:{getCurrentPosition:(_,fail)=>fail({code})},
    }),code);
    await bookingForm.getByRole("button",{name:"Use current location"}).click();
    await bookingForm.getByText(new RegExp("Location "+message)).waitFor();
  }
  await page.setViewportSize(originalViewport);
  console.log("GPS errors, responsive map click and scheduled booking persistence passed");
  await client.query("update profiles set online=false where id='shop'");
  await page.goto(profile);
  await page.getByText("Offline",{exact:false}).first().waitFor();
  assert.equal(await page.getByText("Book Now",{exact:true}).count(),0);
  console.log("Offline profile passed");
  await client.query("insert into auth_user(id,name,email,role) values ('other','Other','other@example.invalid','CUSTOMER')");
  const states = (await client.query("select unnest(enum_range(null::booking_status)) status")).rows;
  const cancellable = ["REQUESTED","ACCEPTED","ON_THE_WAY","ARRIVED","ESTIMATE_PENDING","ESTIMATE_APPROVED"];
  const create = async (owner,status) => {
    const result = await client.query(`insert into bookings(owner,mechanic,registration,business,service,address,problem,status,estimate,scope)
      values ($1,'shop','TEST001','Test Motors','Oil Change','PrivateCustomer','Test booking',$2,450,'Inspect filter') returning id`,[owner,status]);
    return result.rows[0].id;
  };
  const details = origin + "/customer/bookings/";
  const other = await create("other","REQUESTED");
  for (const id of [other,randomUUID(),"invalid"]) {
    const response = await page.request.get(details+id);
    assert.equal(response.status(),404);
    assert.doesNotMatch(await response.text(),/PrivateCustomer|Test booking/);
  }
  const links = {};
  for(const {status} of states){
    const id = await create("driver",status);
    links[status] = details+id;
    if(status==="ACCEPTED") await client.query(`insert into admin_audit(actor,entity,target,action,note,created)
      values ('shop','bookings',$1,'ACCEPTED','PrivateAudit','2026-12-15T08:15:00Z')`,[id]);
    const response = await page.goto(details+id);
    assert.equal(response.status(),200,status);
    const main = page.locator("main");
    assert.ok((await main.innerText()).includes(status.replaceAll("_"," ")),status);
    assert.equal(await main.locator("ol li").count(),status==="CANCELLED"?9:8);
    assert.equal(await main.getByText("Approve estimate",{exact:true}).count(),Number(status==="ESTIMATE_PENDING"));
    assert.equal(await main.getByText("Reject estimate",{exact:true}).count(),Number(status==="ESTIMATE_PENDING"));
    assert.equal(await main.getByText("Cancel booking",{exact:true}).count(),Number(cancellable.includes(status)));
    assert.equal(await main.getByText("Post review",{exact:true}).count(),Number(status==="PAYMENT_COMPLETED"));
    assert.equal(await main.locator("ol time").count(),status==="ACCEPTED"?2:1);
    if(status==="ACCEPTED") {
      assert.equal(await main.locator("ol time").last().getAttribute("datetime"),"2026-12-15T08:15:00.000Z");
      assert.doesNotMatch(await page.content(),/PrivateAudit/);
    }
  }
  for(const [tab,status] of [["Active","REQUESTED"],["Completed","COMPLETED"],["Cancelled","CANCELLED"]]){
    await page.goto(origin+"/customer/bookings?tab="+tab);
    for(const candidate of ["REQUESTED","COMPLETED","CANCELLED"]) {
      const path = new URL(links[candidate]).pathname;
      assert.equal(await page.locator('main a[href="'+path+'"]').count(), Number(candidate===status));
    }
  }
  await page.goto(links.ESTIMATE_PENDING);
  for(const width of [375,768,1440]){
    await page.setViewportSize({width,height:850});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"Booking overflow "+width);
  }
  const approval = page.waitForResponse(r=>r.url()===origin+"/api/customer");
  await page.getByRole("button",{name:"Approve estimate"}).click();
  const result = await approval;
  assert.equal(result.status(),200,await result.text());
  await page.getByText("ESTIMATE APPROVED",{exact:true}).first().waitFor();
  const revisionId = await create("driver","ESTIMATE_PENDING");
  await page.goto(details+revisionId);
  await page.getByText("Reject estimate",{exact:true}).click();
  await page.getByLabel("Reason for rejection").fill("Please clarify labour");
  await page.getByRole("button",{name:"Request revision"}).click();
  await page.getByText(/Awaiting revision/).waitFor();
  await page.getByText("Cancel booking",{exact:true}).click();
  await page.getByLabel("Cancellation reason").fill("Service no longer needed");
  page.once("dialog",dialog=>dialog.accept());
  await page.getByRole("button",{name:"Cancel request"}).click();
  await page.getByText("CANCELLED",{exact:true}).first().waitFor();
  await page.goto(links.PAYMENT_COMPLETED);
  await page.getByLabel("Rating",{exact:true}).fill("4");
  await page.getByLabel("Comment",{exact:true}).fill("Clear explanation");
  await page.getByRole("button",{name:"Post review"}).click();
  await page.getByText(/Clear explanation/).waitFor();
  console.log("Estimate rejection, cancellation and paid review passed");
  const guest = await browser.newPage();
  guest.setDefaultTimeout(8000);
  await guest.goto(links.REQUESTED);
  assert.equal(new URL(guest.url()).searchParams.get("next"),new URL(links.REQUESTED).pathname);
  await guest.fill("[name=email]","driver@example.invalid");
  await guest.fill("[name=password]",password);
  await guest.getByRole("button",{name:"Log in",exact:true}).click();
  await guest.waitForURL(links.REQUESTED);
  console.log("Booking details passed for",states.length,"states, ownership, timestamps, tabs, widths, approval and login return");
  const id = links.ACCEPTED.split("/").at(-1);
  const endpoint = origin+"/api/bookings/"+id+"/messages";
  const tech = await browser.newPage();
  tech.setDefaultTimeout(12000);
  assert.equal((await tech.request.get(endpoint)).status(),401);
  await client.query("insert into auth_account(id,user_id,account_id,provider_id,password) values ('shop-login','shop','shop','credential',$1)",[await hashPassword(password)]);
  const targetJob = origin+"/mechanic/active?q="+id;
  const notices=["PAYMENT_COMPLETED","COMPLETED","CANCELLED"];
  for(const state of notices){
    await client.query("insert into notifications(user_id,type,title,message,related_booking_id) values ('shop','BOOKING_REQUESTED',$1,'Fixture',$2)",[state,links[state].split("/").at(-1)]);
  }
  await tech.goto(targetJob);
  await tech.fill("[name=email]","owner@example.invalid");
  await tech.fill("[name=password]",password);
  await tech.getByRole("button",{name:"Log in",exact:true}).click();
  await tech.waitForURL(targetJob);
  for(const state of notices){
    const path="/mechanic/bookings/"+links[state].split("/").at(-1);
    await tech.getByRole("button",{name:/^Notifications/}).first().click();
    await tech.locator('a[href="'+path+'"]').filter({hasText:"Open booking"}).first().click();
    await tech.waitForURL(origin+path);
    await tech.getByRole("heading",{name:"Service timeline"}).waitFor();
    assert.equal((await tech.request.get(origin+path)).status(),200);
    assert.equal((await client.query("select is_read from notifications where title=$1",[state])).rows[0].is_read,true);
  }
  console.log("Notification links and read state passed");
  const jobPage=origin+"/mechanic/bookings/"+id;
  assert.equal((await tech.goto(jobPage)).status(),200);
  await tech.getByRole("heading",{name:"Booking details"}).waitFor();
  assert.equal(await tech.locator("ol time").last().getAttribute("datetime"),"2026-12-15T08:15:00.000Z");
  console.log("Mechanic deep link passed");
  await tech.getByText("Customer messages",{exact:true}).click();
  await page.goto(links.ACCEPTED);
  await page.getByText("No messages yet.").waitFor();
  // Simulate a lost response after the database has already committed.
  await page.route(endpoint, async route=>{
    if (route.request().method() !== "POST") return route.continue();
    const committed = await route.fetch();
    assert.equal(committed.status(),201);
    await route.abort("connectionreset");
  });
  await page.getByLabel("Booking message",{exact:true}).fill("Meet by the gate");
  await page.getByRole("button",{name:"Send message"}).click();
  await page.getByRole("button",{name:"Retry message"}).waitFor();
  await page.unroute(endpoint);
  await page.getByRole("button",{name:"Retry message"}).click();
  await tech.getByText("Meet by the gate",{exact:true}).waitFor();
  await tech.getByLabel("Booking message",{exact:true}).fill("Arriving shortly");
  await tech.getByRole("button",{name:"Send message"}).click();
  await page.getByText("Arriving shortly",{exact:true}).waitFor();
  await page.reload();
  await page.getByText("Arriving shortly",{exact:true}).waitFor();
  const postMessage = (path,data)=>page.request.post(path,{headers:{Origin:origin},data});
  const payload = {clientId:randomUUID(),body:"Retry once"};
  const forbidden = origin+"/api/bookings/"+other+"/messages";
  assert.equal((await page.request.get(forbidden)).status(),404);
  assert.equal((await postMessage(forbidden,payload)).status(),404);
  assert.equal((await postMessage(endpoint,{...payload,body:"  "})).status(),400);
  assert.equal((await postMessage(endpoint,{...payload,body:"x".repeat(1001)})).status(),400);
  assert.equal((await postMessage(endpoint,{...payload,sender:"shop"})).status(),400);
  const retry = await Promise.all([postMessage(endpoint,payload),postMessage(endpoint,payload)]);
  assert.deepEqual(retry.map(r=>r.status()).sort(),[200,201]);
  const saved = await (await tech.request.get(endpoint)).json();
  assert.deepEqual(saved.messages.map(m=>m.mine),[false,true,false]);
  assert.equal((await postMessage(origin+"/api/bookings/"+links.COMPLETED.split("/").at(-1)+"/messages",payload)).status(),409);
  await client.query("insert into booking_messages(booking,sender,client_id,body) select $1,'driver',gen_random_uuid(),'Rate fixture' from generate_series(1,15)",[id]);
  assert.equal((await postMessage(endpoint,{...payload,clientId:randomUUID()})).status(),429);
  await client.query("update bookings set mechanic='pending' where id=$1",[id]);
  assert.equal((await tech.request.get(endpoint)).status(),404);
  assert.equal((await tech.request.post(endpoint,{headers:{Origin:origin},data:payload})).status(),404);
  console.log("Booking chat passed: delivery in both directions, reload, access revocation, validation, retry, rate limit and closed booking");
  }
  }
} finally {
  mail?.close();
  await browser?.close();
  if (server?.pid && server.exitCode===null) {
    const exit = once(server,"exit");
    server.kill();
    await exit;
  }
  try {
    if(created && /^mechnow_public_[a-f0-9]{32}$/.test(schema))
      await client.query("drop schema "+schema+" cascade");
  } finally { await client.end(); }
}
