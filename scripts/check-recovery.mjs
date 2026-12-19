import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {makeSignature} from 'better-auth/crypto';
import pg from 'pg';
import {io} from 'socket.io-client';
const origin='http://127.0.0.1:34271',relay='http://127.0.0.1:34272';
const secret=crypto.randomUUID()+crypto.randomUUID();
const env={...process.env,BETTER_AUTH_SECRET:secret,BETTER_AUTH_URL:origin,SOCKET_IO_PORT:'34272',NODE_ENV:'production',TRANSLATION_ENABLED:'false'};
// Refuse any database except the dedicated disposable local test cluster.
if(env.DATABASE_URL!=="postgresql://mech_lab@127.0.0.1:55487/postgres")
  throw new Error("Use the disposable error test cluster only");
const pool=new pg.Pool({connectionString:env.DATABASE_URL});
const children=[],sockets=[];
let browser;
async function start(args,url){
 const child=spawn(process.execPath,args,{env,stdio:'ignore',windowsHide:true});
 children.push(child);
 for(let i=0;i<55;i++){
   if(child.exitCode!==null)throw new Error('start failed');
   try{if((await fetch(url)).ok)return;}catch{await new Promise(r=>setTimeout(r,250));}
 }
 throw new Error('server unavailable');
}
try{
 assert.equal((await pool.query("select count(*) from auth_user")).rows[0].count,"0");
 await start(['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','34271'],origin+'/api/health');
 await start(['scripts/realtime-server.mjs'],relay+'/socket.io/?EIO=4&transport=polling');
 browser=await chromium.launch({channel:'msedge',headless:true});
 const page=await browser.newPage();
 page.setDefaultTimeout(5000);
 for(const [path,status,title] of [['/missing-smoke',404,'wrong turn'],['/maintenance',200,'workshop'],['/access-denied',403,'restricted']]){
  for(const width of [375,768,1440]){
   await page.setViewportSize({width,height:740});
   const response=await page.goto(origin+path);
   console.log(path,width,response.status());
   assert.equal(response.status(),status);
   await page.getByRole('heading',{name:new RegExp(title,'i')}).waitFor({timeout:4000});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
 }
 const redirect=async cookie=>(await fetch(origin+'/return-home',{redirect:'manual',headers:{cookie}})).headers.get('location');
 assert.equal(await redirect(''),'/');
 const cookies={};
 for(const role of ['CUSTOMER','MECHANIC','ADMIN']){
   const id=crypto.randomUUID(),token=crypto.randomUUID();
   await pool.query("insert into auth_user(id,name,email,email_verified,role) values ($1,$2,$3,true,$2::text::user_role)",[id,role,id+'@example.invalid']);
   await pool.query("insert into auth_session(id,user_id,token,expires_at) values ($1,$2,$3,now()+interval '1 hour')",[crypto.randomUUID(),id,token]);
   const cookie="better-auth.session_token="+encodeURIComponent(token+"."+await makeSignature(token,secret));
   cookies[role]={cookie,id};
   assert.equal(await redirect(cookie),'/'+role.toLowerCase()+'/dashboard');
 }
 console.log('Guest and all authenticated return destinations passed');
 await pool.query("insert into profiles(id,state) values ($1,'APPROVED')",[cookies.MECHANIC.id]);
 const job=(await pool.query("insert into bookings(owner,mechanic,registration,business,service,address,problem,status) values ($1,$2,'fixture','fixture','Test','Test','Test','ACCEPTED') returning id",[cookies.CUSTOMER.id,cookies.MECHANIC.id])).rows[0].id;
 const socketFor=(cookie='')=>{const socket=io(relay,{extraHeaders:{cookie},forceNew:true,reconnection:false,timeout:3000});sockets.push(socket);return socket};
 const wait=(socket,event)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('event timeout '+event)),5000);socket.once(event,()=>{clearTimeout(timer);resolve()})});
 await wait(socketFor(),'connect_error');
 for(const role of ['CUSTOMER','MECHANIC','ADMIN']){
   const socket=socketFor(cookies[role].cookie);
   await wait(socket,'connect');
   const join=()=>socket.timeout(3000).emitWithAck('booking:join',job);
   assert.equal((await join()).ok,role!=='ADMIN');
   socket.disconnect();socket.connect();await wait(socket,'connect');
   assert.equal((await join()).ok,role!=='ADMIN');
 }
 console.log('Socket auth, both participants, unrelated admin denial and reconnect passed');
} catch(e){console.error(e.name,e.code??'',"Recovery smoke failed");process.exitCode=1}
finally{for(const socket of sockets)socket.disconnect();await browser?.close();for(const child of children)child.kill();await pool.end()}
