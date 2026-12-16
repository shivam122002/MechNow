import { createServer } from "node:http";
import { Server } from "socket.io";
import pg from "pg";

const pool = new pg.Pool({connectionString:process.env.DATABASE_URL});
const http = createServer();
const io = new Server(http,{cors:{origin:process.env.BETTER_AUTH_URL ?? "http://localhost:3000",credentials:true}});
io.use(async (socket,next)=>{
  try {
    const raw=socket.handshake.headers.cookie?.match(/better-auth\.session_token=([^;]+)/)?.[1];
    if(!raw) return next(new Error("Unauthorized"));
    const {rows}=await pool.query("select u.id,u.role from auth_session s join auth_user u on u.id=s.user_id where s.token=$1 and s.expires_at>now() limit 1",[decodeURIComponent(raw)]);
    if(!rows[0]) return next(new Error("Unauthorized"));
    socket.data.user=rows[0]; next();
  } catch { next(new Error("Unauthorized")); }
});
io.on("connection",socket=>{
  const user=socket.data.user;
  socket.join(`user:${user.id}`); socket.join(`role:${String(user.role).toLowerCase()}`);
});
let watermark = new Date(0);
setInterval(async()=>{
  try {
    const {rows}=await pool.query("select id,user_id,title,message,created,related_booking_id from notifications where created>$1 order by created asc limit 500",[watermark]);
    for(const row of rows){
      io.to(`user:${row.user_id}`).emit("notification:new",row);
      const at=new Date(row.created); if(at>watermark) watermark=at;
    }
  } catch { /* database remains the source of truth, next poll retries */ }
},2000);
const port=Number(process.env.SOCKET_IO_PORT ?? 3100);
http.listen(port,()=>console.log(`MECHNOW realtime server listening on ${port}`));
