import assert from "node:assert/strict";
import {hashPassword} from "better-auth/crypto";
import {readFile} from "node:fs/promises";

export async function checkPortals({browser,client,origin,password}){
  const errors=[];
  const widths=[320,375,390,430,768,1024,1280,1440,1920];
  const png="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  const auth=await browser.newPage();
  auth.setDefaultTimeout(8000);
  auth.on("pageerror",e=>errors.push(e.message));
  for(const path of ["/login","/register","/mechanic/register","/reset-password","/forgot-password"]){
    await auth.goto(origin+path);
    const form=auth.locator("main form");
    await form.waitFor();
    if(path.endsWith("register")){
      assert.deepEqual(await form.locator("input").evaluateAll(nodes=>nodes.map(n=>n.name)),["name","email","phone","password","confirm"]);
    }
    if(path==="/forgot-password")assert.equal(await auth.locator('a[href="/forgot-password"]').count(),0);
    const inputs=form.locator('input[type="password"]');
    const count=await inputs.count();
    assert.equal(count,path.endsWith("register")?2:path==="/forgot-password"?0:1);
    for(const width of [320,375,768,1440]){
      await auth.setViewportSize({width,height:820});
      assert.ok(await auth.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      for(let i=0;i<count;i++){
        const input=inputs.nth(i);
        const name=await input.getAttribute("name");
        const toggle=form.locator('button[aria-controls="'+name+'"]');
        await input.fill("FixtureValue01");
        await input.press("Tab");
        assert.ok(await toggle.evaluate(el=>el===document.activeElement&&parseFloat(getComputedStyle(el).outlineWidth)>0&&el.offsetWidth>=44&&el.offsetHeight>=44));
        await toggle.press("Space");
        assert.equal(await form.locator('[name="'+name+'"]').getAttribute("type"),"text");
        await toggle.press("Enter");
        assert.equal(await input.inputValue(),"FixtureValue01");
      }
    }
    if(path==="/register"){
      await form.locator("[name=name]").fill("Fixture Driver");
      await form.locator("[name=email]").fill("test@example.invalid");
      await form.locator("[name=phone]").fill("9000000000");
      await form.locator("[name=confirm]").fill("Mismatch");
      await form.getByRole("button",{name:"Create an account"}).click();
      const alert=auth.getByRole("alert").filter({hasText:"Passwords must match"});
      await alert.waitFor();
      const ratio=await alert.evaluate(el=>{
        function luminance(rgb){
          const [r,g,b]=rgb.match(/\d+/g).map(n=>Number(n)/255).map(n=>n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4);
          return 0.2126*r+0.7152*g+0.0722*b;
        }
        const style=getComputedStyle(el);
        return (luminance(style.backgroundColor)+0.05)/(luminance(style.color)+0.05);
      });
      assert.ok(ratio>=4.5);
      console.log("Auth alert contrast",ratio.toFixed(2));
      assert.equal(await form.locator("[name=confirm]").getAttribute("aria-invalid"),"true");
    }
  }
  await auth.close();
  console.log("Auth forms and keyboard toggles passed");
  const fixture=await browser.newPage();
  await fixture.setContent("Verification document fixture");
  const pdf=(await fixture.pdf()).toString("base64");
  await fixture.close();
  await client.query("insert into auth_user(id,name,email,email_verified,role) values ('ops','Operations','ops@example.invalid',true,'ADMIN')");
  await client.query("insert into auth_account(id,user_id,account_id,provider_id,password) values ('ops-login','ops','ops','credential',$1),('tech-login','shop','shop','credential',$1)",[await hashPassword(password)]);
  await client.query("update profiles set files=$1 where id='pending'",[{identity:"data:image/png;base64,"+png,support:"data:application/pdf;base64,"+pdf}]);
  await client.query(`with paid as (
    insert into bookings(owner,mechanic,registration,business,service,address,problem,status,estimate)
    select 'driver','shop','TEST001','Test Motors','Oil Change','Test gate','Fixture','PAYMENT_COMPLETED',200 from generate_series(1,101) returning id
  ) insert into mechanic_earnings(booking,mechanic,gross,platform_fee,net) select id,'shop',200,20,180 from paid`);
  const jobs=await client.query(`insert into bookings(owner,mechanic,registration,business,service,address,problem,status,estimate)
    select 'driver','shop','TEST001','Test Motors','Oil Change','Test gate','Fixture',s::booking_status,500
    from unnest(array['COMPLETED','CANCELLED','ACCEPTED']) s returning id,status`);
  const cancelled=jobs.rows.find(r=>r.status==="CANCELLED").id;
  await client.query("insert into notifications(user_id,type,title,message,related_booking_id) values ('driver','BOOKING_CANCELLED','Cancelled fixture','Fixture',$1)",[cancelled]);
  const service=(await client.query("insert into service_categories(name,description) values ('Fixture repairs','Test repair category') returning id")).rows[0].id;
  async function login(portal,email){
    const page=await browser.newPage();
    page.setDefaultTimeout(12000);
    page.on("console",msg=>{
      if(msg.type()==="error" && !msg.text().includes("WebSocket"))errors.push([page.url(),msg.text().slice(0,130)]);
    });
    page.on("pageerror",e=>errors.push([page.url(),e.message]));
    await page.route("https://**/*",r=>r.fulfill({body:Buffer.from(png,"base64"),contentType:"image/png",headers:{"Access-Control-Allow-Origin":"*"}}));
    const path=origin+"/"+portal+"/dashboard";
    await page.goto(path);
    await page.fill("[name=email]",email+"@example.invalid");
    await page.fill("[name=password]",password);
    await page.getByRole("button",{name:"Log in",exact:true}).click();
    await page.waitForURL(path);
    return page;
  }
  const [customer,tech,admin]=await Promise.all([login("customer","driver"),login("mechanic","owner"),login("admin","ops")]);
  console.log("Three role logins passed");
  async function visit(page,path){
    const response=await page.goto(origin+path);
    assert.equal(response.status(),200,path);
    await page.locator("main").first().waitFor();
    assert.equal(new URL(page.url()).pathname,path.split("?")[0]);
  }
  async function sweep(page,paths){
    for(const path of paths){
      await visit(page,path);
      for(const width of widths){
        await page.setViewportSize({width,height:800});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
        const issues=await page.evaluate(()=>{
          const issues=[];
          if(document.documentElement.scrollWidth>innerWidth)issues.push("overflow "+document.documentElement.scrollWidth);
          for(const button of document.querySelectorAll("button")){
            if(button.offsetWidth && !(button.textContent.trim()||button.getAttribute("aria-label")||button.title||button.querySelector(".sr-only"))) issues.push("unnamed button "+button.outerHTML.slice(0,80));
          }
          const nav=document.querySelector('nav[aria-label="Quick navigation"]');
          const main=document.querySelector("main");
          if(nav?.offsetHeight && main && parseFloat(getComputedStyle(main).paddingBottom)<nav.offsetHeight)issues.push("bottom clearance");
          return issues;
        });
        if(path!=="/"){
          const account=page.locator("header summary").first();
          await account.click();
          const menu=page.locator("header details[open] > div").first();
          const bounds=await menu.boundingBox();
          if(!bounds || bounds.x<0 || bounds.x+bounds.width>width)issues.push("account popover");
          await page.keyboard.press("Escape");
          await menu.waitFor({state:"hidden"});
          if(width<1024){
            await page.getByRole("button",{name:"Open menu",exact:true}).click();
            const drawer=page.locator("dialog[open]").first();
            const b=await drawer.boundingBox();
            if(!b || b.x<0 || b.x+b.width>width)issues.push("sidebar");
            await page.keyboard.press("Escape");
          }
        }
        if(issues.length)errors.push([path,width,issues]);
      }
      console.log("Swept",path);
    }
  }
  await Promise.all([sweep(customer,["/","/customer/dashboard","/customer/find"]),sweep(tech,["/mechanic/dashboard"]),sweep(admin,["/admin/dashboard","/admin/bookings"])]);
  console.log("Sweep issues",errors.slice(0,5));
  await visit(customer,"/customer/dashboard");
  await customer.locator('main a[href="/customer/bookings?tab=Active"]').waitFor();
  await visit(customer,"/customer/notifications");
  await customer.locator("main").getByText("Cancelled fixture").waitFor();
  await customer.getByRole("button",{name:/^Notifications/}).first().click();
  await customer.getByRole("dialog").getByText("Cancelled fixture").waitFor();
  await customer.locator("main h1").click();
  await customer.getByRole("dialog",{name:"Notifications"}).waitFor({state:"hidden"});
  await visit(customer,"/customer/bookings/"+cancelled);
  await customer.locator("ol").getByText("Cancelled",{exact:true}).waitFor();
  await customer.getByText(/Read-only/).waitFor();
  await visit(customer,"/customer/vehicles");
  await customer.getByText("Vehicle details",{exact:true}).click();
  await customer.getByRole("button",{name:"Remove",exact:true}).click();
  await customer.getByRole("dialog",{name:"Remove vehicle"}).waitFor();
  await customer.keyboard.press("Escape");
  assert.equal((await client.query("select count(*) from vehicles")).rows[0].count,"1");
  await visit(customer,"/customer/profile");
  await customer.getByText("Default service location").waitFor();
  console.log("Customer actions, notifications, cancellation, messages, garage and profile passed");
  for(const path of ["dashboard","earnings"]){
    await visit(tech,"/mechanic/"+path);
    await tech.getByText("₹18,180",{exact:true}).waitFor();
  }
  await tech.getByText(/₹500 · 1 pending/).waitFor();
  assert.equal(await tech.locator("main article").count(),100);
  await client.query("insert into reviews(booking,rating,moderation,comment) select booking,5,'VISIBLE','Test review' from mechanic_earnings limit 1");
  await visit(tech,"/mechanic/reviews");
  await tech.getByText(/1 review$/).waitFor();
  await visit(tech,"/mechanic/completed");
  await tech.getByRole("heading",{level:1,name:"Completed jobs"}).waitFor();
  await tech.getByRole("button",{name:/Confirm cash payment/}).waitFor();
  tech.once("dialog",d=>d.dismiss());
  await tech.getByRole("button",{name:/Confirm cash payment/}).click();
  await visit(tech,"/mechanic/profile");
  await tech.locator('input[name="photo"]').setInputFiles({name:"logo.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
  await tech.getByRole("button",{name:"Save profile"}).click();
  await tech.getByText("Profile updated").waitFor();
  const files=(await client.query("select files from profiles where id='shop'")).rows[0].files;
  assert.equal(files.identity,"PrivateDocument");
  assert.equal(files.photo,"data:image/png;base64,"+png);
  await tech.setViewportSize({width:1280,height:800});
  await visit(tech,"/mechanic/area");
  assert.ok((await tech.locator('iframe[title="Workshop location"]').boundingBox()).y<800);
  await tech.locator('header a[href="/mechanic/verification"]').click();
  await tech.waitForURL("**/mechanic/verification");
  await tech.getByText(/Identity document/).waitFor();
  console.log("Earnings, cash, area and verification passed");
  for(const route of ["applications","customers","mechanics","bookings"]){
    await visit(admin,"/admin/"+route);
    for(const width of [375,768,1024,1280,1440]){
      await admin.setViewportSize({width,height:800});
      const link=admin.locator("main td a").first();
      await link.waitFor();
      const box=await link.boundingBox();
      assert.ok(box.height<60 && box.x+box.width<=width,route+" action "+width);
      if(width===768)assert.ok(await admin.locator("main td > span").first().isVisible());
    }
  }
  console.log("Admin tables passed");
  await visit(admin,"/admin/applications?id=pending");
  for(const i of [0,1]){
    const button=admin.getByRole("button",{name:"Preview Inline"}).nth(i);
    await button.click();
    await admin.locator("dialog[open] "+(i?"iframe":"img")).waitFor();
    await admin.keyboard.press("Escape");
    await admin.locator("dialog[open]").waitFor({state:"hidden"});
    assert.ok(await button.evaluate(el=>el===document.activeElement));
  }
  assert.equal((await customer.request.get(origin+"/api/admin?id=pending&key=identity")).status(),403);
  await visit(admin,"/admin/reports?days=30");
  assert.equal(await admin.locator("select[name=days]").inputValue(),"30");
  await admin.locator("main svg[role=img]").first().waitFor();
  const download=admin.waitForEvent("download");
  await admin.getByText("Export CSV").first().click();
  const csv=await readFile(await (await download).path(),"utf8");
  assert.match(csv,/"Month","Customers","Mechanics"/);
  await visit(admin,"/admin/services?id="+service);
  await admin.locator('input[name="active"]').uncheck();
  await admin.locator('textarea[name="note"]').fill("Retire test category");
  await admin.getByRole("button",{name:"Save category"}).click();
  await admin.getByRole("dialog",{name:"Deactivate category?"}).waitFor();
  await admin.getByRole("button",{name:"Cancel",exact:true}).click();
  assert.ok((await client.query("select active from service_categories where id=$1",[service])).rows[0].active);
  console.log("Document previews, CSV and deactivation guard passed");
  await client.query(`update profiles set state='APPROVED',offers=(select offers from profiles where id='shop'),data=$1 where id='pending'`,
    [{business:"Nearby Garage",location:"Pune",radius:"15",point:"18.51,73.97",vehicles:"Car",services:"Oil Change"}]);
  await visit(customer,"/customer/find?location=18.51,73.97&type=Car");
  const cards=customer.locator("article h2 button");
  assert.equal(await cards.count(),2);
  assert.equal(await cards.first().innerText(),"Nearby Garage");
  await customer.getByLabel("Sort by").selectOption("Highest Rated");
  assert.equal(await cards.first().innerText(),"Test Motors");
  await cards.first().focus();
  await customer.locator('button[aria-label="Show Test Motors"][aria-pressed=true]').waitFor();
  await customer.getByRole("link",{name:"Clear filters"}).click();
  await customer.waitForURL(origin+"/customer/find");
  assert.equal(await customer.locator("select[name=type]").first().inputValue(),"");
  assert.equal(await customer.locator("input[name=location]").first().inputValue(),"");
  console.log("Multi-provider sort, marker focus and filter reset passed");
  assert.deepEqual(errors,[]);
}

