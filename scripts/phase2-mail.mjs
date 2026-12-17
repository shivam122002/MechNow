import assert from "node:assert/strict";
import {createServer} from "node:http";
import {randomUUID} from "node:crypto";
import {once} from "node:events";

export async function captureMail(){
  const key=randomUUID();
  const inbox=[];
  const listener=createServer(async(req,res)=>{
    if(req.headers.authorization!=="Bearer "+key){res.writeHead(403).end();return}
    let raw="";
    for await(const chunk of req)raw+=chunk;
    inbox.push(JSON.parse(raw));
    res.writeHead(200,{"Content-Type":"application/json"}).end(JSON.stringify({id:randomUUID()}));
  });
  listener.listen(0,"127.0.0.1");
  await once(listener,"listening");
  return {
    close:()=>listener.close(),
    env:{MECHNOW_EMAIL_PROVIDER:"resend",RESEND_API_URL:"http://127.0.0.1:"+listener.address().port+"/emails",RESEND_API_KEY:key,EMAIL_FROM:"auth@example.test"},
    async verify(origin){
      const email=randomUUID()+"@example.test";
      const password=randomUUID();
      const post=(path,body)=>fetch(origin+"/api/auth/"+path,{
        method:"POST",headers:{origin,"Content-Type":"application/json"},body:JSON.stringify(body),
      });
      function link(){
        const item=inbox.at(-1);
        assert.ok(item?.to===email);
        const url=new URL(item.text);
        assert.ok(url.origin===origin);
        return url;
      }
      const created=await post("sign-up/email",{email,password,name:"Auth Fixture",phone:"9000000000",accountType:"ADMIN",role:"ADMIN"});
      assert.equal(created.status,200);
      assert.equal((await created.json()).user.role,"CUSTOMER");
      assert.equal((await post("sign-in/email",{email,password})).status,403);
      const verified=await fetch(link(),{redirect:"manual"});
      assert.ok(verified.ok||verified.status===302);
      const login=await post("sign-in/email",{email,password});
      assert.equal(login.status,200);
      const cookie=login.headers.getSetCookie().map(value=>value.split(";")[0]).join("; ");
      const session=async()=> (await fetch(origin+"/api/auth/get-session",{headers:{cookie}})).json();
      assert.ok((await session())?.user.emailVerified);
      assert.equal((await post("request-password-reset",{email,redirectTo:origin+"/reset-password"})).status,200);
      const reset=await fetch(link(),{redirect:"manual"});
      const token=new URL(reset.headers.get("location"),origin).searchParams.get("token");
      assert.ok(token);
      const body={token,newPassword:randomUUID()};
      assert.equal((await post("reset-password",body)).status,200);
      assert.equal(await session(),null);
      assert.equal((await post("reset-password",body)).status,400);
      assert.equal((await post("sign-in/email",{email,password:body.newPassword})).status,200);
      console.log("Local mail fixture passed registration, role restriction, verification, reset, session revocation, token replay and re-login");
    },
  };
}
