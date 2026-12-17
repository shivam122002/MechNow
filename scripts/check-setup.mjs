import assert from "node:assert/strict";

export async function checkSetup({browser,client,origin,password}){
  await client.query("update profiles set state='DRAFT', step=case when id='shop' then 3 else 2 end,online=false where id in ('driver','shop')");
  await client.query("insert into auth_account(id,user_id,account_id,provider_id,password) select 'tech-login','shop','shop','credential',password from auth_account where id='login'");
  async function open(role,email){
    const page=await browser.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(origin+"/portal/"+role);
    await page.fill("[name=email]",email+"@example.invalid");
    await page.fill("[name=password]",password);
    await page.getByRole("button",{name:"Log in",exact:true}).click();
    await page.waitForURL(origin+"/portal/"+role);
    return page;
  }
  async function widths(page,step){
    await page.locator('[role=progressbar][aria-valuenow="'+step+'"]').waitFor();
    for(const width of [320,375,768,1440]){
      await page.setViewportSize({width,height:900});
      assert.ok(await page.evaluate(()=>{
        const logo=document.querySelector("header a").getBoundingClientRect();
        const logout=document.querySelector("header button").getBoundingClientRect();
        return document.documentElement.scrollWidth<=innerWidth&&logo.height<=44&&logo.right<logout.left&&
          [...document.querySelectorAll("input[type=checkbox]")].every(input=>{
            const label=input.closest("label").getBoundingClientRect(),box=input.getBoundingClientRect();
            return Math.abs((label.top+label.bottom-box.top-box.bottom)/2)<2;
          });
      }),"layout "+width);
    }
  }
  const customer=await open("customer","driver");
  await widths(customer,3);
  await customer.locator("[name=photo]").setInputFiles({name:"avatar.png",mimeType:"image/png",buffer:Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64")});
  await customer.locator("label img").waitFor();
  await customer.getByText("Finish setup").click();
  await customer.waitForURL(origin+"/customer/dashboard");
  console.log("Customer profile layout, photo and finish passed");
  const tech=await open("mechanic","owner");
  await widths(tech,3);
  await tech.fill("[name=years]","14");
  await tech.fill("[name=specialization]","Bike repairs");
  await tech.getByText("Save and continue").click();
  await widths(tech,4);
  await tech.getByText("General Repair",{exact:true}).click();
  await tech.getByText("Bike",{exact:true}).click();
  await tech.getByText("Save and continue").click();
  await widths(tech,5);
  await tech.getByRole("button",{name:"Back",exact:true}).click();
  await widths(tech,4);
  assert.ok(await tech.getByLabel("Bike",{exact:true}).isChecked());
  assert.ok(await tech.getByLabel("General Repair",{exact:true}).isChecked());
  console.log("Mechanic layout, selections, save and back passed");
}
