import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
const base = "http://localhost:3000";
const email = "phase2-" + randomUUID() + "@example.test";
const password = randomUUID();
const post = (path, body, cookie = "") => fetch(base + "/api/auth/" + path, {
  method:"POST", headers:{"content-type":"application/json",origin:base,cookie}, body:JSON.stringify(body)
});
async function localLink(marker) {
  await new Promise(resolve=>setTimeout(resolve,1500));
  const content = await readFile(".next/dev/logs/next-development.log","utf8");
  const line = content.split("\n").filter(Boolean).map(l=>JSON.parse(l).message).filter(l=>l.includes(marker)).at(-1);
  const url = line?.match(/http:\/\/localhost:3000\/api\/auth\/[^\s"'<>]+/)?.[0];
  assert.ok(url,"Missing development email link");
  return url;
}
const signup = await post("sign-up/email",{email,password,phone:"9876543210",name:"Phase check",accountType:"mechanic",callbackURL:"/login"});
assert.ok(signup.ok, "Sign-up HTTP " + signup.status);
assert.equal((await signup.json()).user.role,"MECHANIC");
assert.equal((await post("sign-in/email",{email,password})).ok,false);
await fetch(await localLink("Verify your MECHNOW account"),{redirect:"manual"});
const login=await post("sign-in/email",{email,password});
assert.ok(login.ok,"Verified login HTTP "+login.status);
const cookie=login.headers.getSetCookie().map(v=>v.split(";")[0]).join("; ");
for(const [role,status] of [["mechanic",200],["admin",307]]) {
  const response = await fetch(base+"/portal/"+role,{headers:{cookie},redirect:"manual"});
  assert.equal(response.status,status);
  if(role==="admin") assert.equal(new URL(response.headers.get("location"),base).pathname,"/mechanic/dashboard");
}
assert.ok((await post("sign-out",{},cookie)).ok);
assert.equal((await fetch(base+"/api/auth/get-session",{headers:{cookie}}).then(r=>r.json())),null);
assert.ok((await post("request-password-reset",{email,redirectTo:base+"/reset-password"})).ok);
const reset=await fetch(await localLink("Reset your MECHNOW password"),{redirect:"manual"});
const token=new URL(reset.headers.get("location"),base).searchParams.get("token");
assert.ok(token);
const nextPassword=randomUUID();
assert.ok((await post("reset-password",{token,newPassword:nextPassword})).ok);
assert.equal((await post("sign-in/email",{email,password})).ok,false);
assert.ok((await post("sign-in/email",{email,password:nextPassword})).ok);
console.log("Verified registration, email verification, role isolation, logout and password reset.");


