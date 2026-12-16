"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { io } from "socket.io-client";
type Notice={id:string;title:string;message:string;created:string;isRead:boolean;relatedBookingId?:string|null};
export function NotificationBell({href}: {href:string}) {
  const [items,setItems]=useState<Notice[]>([]), [open,setOpen]=useState(false), [error,setError]=useState(false);
  async function refresh() { try { const r=await fetch("/api/notifications",{cache:"no-store"}); if(!r.ok) throw new Error(); const data=await r.json(); setItems(data.rows); setError(false); } catch { setError(true); } }
  useEffect(()=>{ const first=window.setTimeout(refresh,0); const id=window.setInterval(refresh,15000); const endpoint=process.env.NEXT_PUBLIC_SOCKET_IO_URL; const socket=endpoint ? io(endpoint,{withCredentials:true,reconnection:true}) : null; socket?.on("notification:new",()=>void refresh()); return()=>{window.clearTimeout(first);window.clearInterval(id); socket?.close();}; },[]);
  const unread=items.filter(x=>!x.isRead).length;
  async function mark(id?:string) { await fetch("/api/notifications",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify(id?{id}:{all:true})}); setItems(xs=>xs.map(x=>id&&x.id!==id?x:{...x,isRead:true})); }
  return <div className="relative">
    <button type="button" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} aria-expanded={open} className="relative p-3" onClick={()=>setOpen(x=>!x)}><Bell size={21}/>{unread>0&&<span className="absolute right-1 top-1 min-w-5 rounded-full bg-brand-600 px-1 text-center text-xs text-white">{unread}</span>}</button>
    {open&&<div role="dialog" aria-label="Notifications" className="absolute right-0 top-12 z-30 w-[min(24rem,calc(100vw-2rem))] rounded-xl border border-line bg-white p-4 shadow-pop"><div className="flex items-center justify-between"><h2 className="font-bold">Notifications</h2>{unread>0&&<button className="text-sm font-semibold text-brand-700" onClick={()=>void mark()}>Mark all read</button>}</div>{error?<p role="alert" className="mt-4 text-sm text-red-700">Notifications are temporarily unavailable.</p>:items.length?<div className="mt-3 grid gap-1">{items.map(n=><div key={n.id} className={"rounded-lg p-3 text-sm "+(!n.isRead?"bg-brand-50":"")}><div className="flex gap-2"><div className="min-w-0 flex-1"><p className="font-semibold">{n.title}</p><p>{n.message}</p><time className="text-xs text-muted">{new Date(n.created).toLocaleString()}</time></div>{!n.isRead&&<button aria-label="Mark notification as read" className="p-1 text-brand-700" onClick={()=>void mark(n.id)}><CheckCheck size={16}/></button>}</div>{n.relatedBookingId&&<Link className="mt-1 inline-block font-semibold text-brand-700" href={href+"/"+n.relatedBookingId}>Open booking</Link>}</div>)}</div>:<p className="mt-4 text-sm text-muted">You have no notifications.</p>}</div>}
  </div>;
}
