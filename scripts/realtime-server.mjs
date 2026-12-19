import { createServer } from "node:http";
import { Server } from "socket.io";
import pg from "pg";
import nextEnv from "@next/env";
import { constantTimeEqual, makeSignature } from "better-auth/crypto";

nextEnv.loadEnvConfig(process.cwd());

const pool = new pg.Pool({connectionString:process.env.DATABASE_URL});
const http = createServer();
const io = new Server(http,{cors:{origin:process.env.BETTER_AUTH_URL ?? "http://localhost:3000",credentials:true}});
const joined = new Map();
function report(operation){
  const id=crypto.randomUUID();
  console.error(JSON.stringify({timestamp:new Date().toISOString(),module:"realtime",operation,
    environment:process.env.NODE_ENV??"development",severity:"ERROR",code:"REALTIME_ERROR",requestId:id,correlationId:id}));
}
pool.on("error",()=>report("pool"));

io.use(async (socket,next)=>{
  try {
    const raw=socket.handshake.headers.cookie?.match(/(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=([^;]+)/)?.[1];
    const secret=process.env.BETTER_AUTH_SECRET;
    if(!raw || !secret) return next(new Error("Unauthorized"));
    const signed=decodeURIComponent(raw);
    const split=signed.lastIndexOf(".");
    const token=signed.slice(0,split);
    if(split<1 || !constantTimeEqual(await makeSignature(token,secret),signed.slice(split+1)))
      return next(new Error("Unauthorized"));
    const {rows}=await pool.query("select u.id,u.role from auth_session s join auth_user u on u.id=s.user_id left join restrictions r on r.id=u.id where u.email_verified and not coalesce(r.suspended,false) and s.token=$1 and s.expires_at>now() limit 1",[token]);
    if(!rows[0]) return next(new Error("Unauthorized"));
    socket.data.user=rows[0]; socket.data.sessionToken=token; next();
  } catch { report("authenticate"); next(new Error("Unauthorized")); }
});
io.on("connection",socket=>{
  const user=socket.data.user;
  socket.join(`user:${user.id}`); socket.join(`role:${String(user.role).toLowerCase()}`);
  socket.on("booking:join",async (bookingId,ack)=>{
    const done=typeof ack === "function" ? ack : ()=>{};
    if(typeof bookingId !== "string" || !/^[0-9a-f-]{36}$/i.test(bookingId)) return done({ok:false,error:"Invalid booking"});
    try {
      const {rows}=await pool.query("select id from bookings where id=$1 and owner=$2 or id=$1 and mechanic=$2 limit 1",[bookingId,user.id]);
      if(!rows[0]) return done({ok:false,error:"Booking unavailable"});
      const room=`booking:${bookingId}`; socket.join(room); joined.set(`${socket.id}:${room}`,Date.now()); done({ok:true});
    } catch { report("join"); done({ok:false,error:"Booking unavailable"}); }
  });
  socket.on("booking:leave",bookingId=>{if(typeof bookingId === "string") socket.leave(`booking:${bookingId}`);});
  socket.on("disconnect",()=>{
    for(const key of joined.keys()) if(key.startsWith(`${socket.id}:`)) joined.delete(key);
    if(user.role === "MECHANIC") {
      setTimeout(async()=>{
        const stillConnected=[...io.sockets.sockets.values()].some(item=>item.data.user?.id===user.id);
        if(stillConnected) return;
        try {
          await pool.query("update profiles set online=false where id=$1 and online=true",[user.id]);
          io.emit("presence:changed",{userId:user.id,online:false});
        } catch { report("presence"); }
      },30000);
    }
  });
});
let watermark = new Date(0);
let messageWatermark = 0;
let locationWatermark = new Date(0);
setInterval(async()=>{
  try {
    const {rows}=await pool.query("select id,user_id,title,message,created,related_booking_id from notifications where created>$1 order by created asc limit 500",[watermark]);
    for(const row of rows){
      io.to(`user:${row.user_id}`).emit("notification:new",row);
      const at=new Date(row.created); if(at>watermark) watermark=at;
    }
  } catch { report("notifications"); }
  try {
    const {rows}=await pool.query("select id,booking from booking_messages where id>$1 order by id asc limit 500",[messageWatermark]);
    for(const row of rows){ io.to(`booking:${row.booking}`).emit("booking:message",row); messageWatermark=Math.max(messageWatermark,Number(row.id)); }
  } catch { report("messages"); }
  try {
    const {rows}=await pool.query("select booking,user_id as \"userId\",latitude,longitude,accuracy,heading,speed,recorded_at as \"recordedAt\" from booking_locations where recorded_at>$1 and exists (select 1 from bookings b where b.id=booking_locations.booking and b.status in ('ACCEPTED','ON_THE_WAY','ARRIVED','ESTIMATE_PENDING','ESTIMATE_APPROVED','SERVICE_IN_PROGRESS')) order by recorded_at asc limit 500",[locationWatermark]);
    for(const row of rows){ io.to(`booking:${row.booking}`).emit("booking:location",row); const at=new Date(row.recordedAt); if(at>locationWatermark) locationWatermark=at; }
  } catch { report("locations"); }
},2000);
const port=Number(process.env.SOCKET_IO_PORT ?? 3100);
http.listen(port,()=>console.log(`MECHNOW realtime server listening on ${port}`));

setInterval(async()=>{
  for(const socket of io.sockets.sockets.values()) {
    try {
      const {rows}=await pool.query("select 1 from auth_session s join auth_user u on s.user_id=u.id left join restrictions r on r.id=u.id where u.email_verified and not coalesce(r.suspended,false) and s.token=$1 and s.expires_at>now() limit 1",[socket.data.sessionToken]);
      if(!rows[0]) socket.disconnect(true);
    } catch { report("session"); socket.disconnect(true); }
  }
},10000);
