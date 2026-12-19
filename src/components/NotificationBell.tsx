"use client";
import { WidgetBoundary } from "./errors/Recovery";
import {readWithRetry} from "@/lib/read-retry";
import { InlineLoader } from "@/components/ui/Loader";
import { usePopover } from "./usePopover";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { io } from "socket.io-client";
type Notice={id:string;title:string;message:string;created:string;isRead:boolean;relatedBookingId?:string|null};
export function NotificationBell(props:Parameters<typeof NotificationBellContent>[0]){
  return <WidgetBoundary label="Notifications"><NotificationBellContent {...props}/></WidgetBoundary>;
}
function NotificationBellContent({href,feed=false}: {href:string;feed?:boolean}) {
  const [items,setItems]=useState<Notice[]>([]), [open,setOpen]=useState(false), [error,setError]=useState(false);
  const popover=usePopover<HTMLDivElement>(useCallback(()=>setOpen(false),[]));
  const [loading,setLoading]=useState(true);
  async function refresh() { try { const r=await readWithRetry("/api/notifications",AbortSignal.timeout(12000)); if(!r.ok) throw new Error(); const data=await r.json(); setItems(data.rows); setError(false); } catch { setError(true); } finally {setLoading(false)} }
  useEffect(()=>{ const first=window.setTimeout(refresh,0); const id=window.setInterval(refresh,15000); window.addEventListener("notifications-read",refresh); const endpoint=process.env.NEXT_PUBLIC_SOCKET_IO_URL; const socket=endpoint ? io(endpoint,{withCredentials:true,reconnection:true}) : null; socket?.on("notification:new",()=>void refresh()); return()=>{window.removeEventListener("notifications-read",refresh);window.clearTimeout(first);window.clearInterval(id); socket?.close();}; },[]);
  const unread=items.filter(x=>!x.isRead).length;
  async function mark(id?:string) { try { const response=await fetch("/api/notifications",{method:"PATCH",keepalive:true,headers:{"content-type":"application/json"},body:JSON.stringify(id?{id}:{all:true})}); if(!response.ok) throw new Error(); window.dispatchEvent(new Event("notifications-read"));setItems(xs=>xs.map(x=>id&&x.id!==id?x:{...x,isRead:true})); } catch {setError(true)} }
  return <div ref={feed?undefined:popover} className="relative">
    {!feed && <button type="button" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} aria-expanded={open} className="relative p-3" onClick={()=>setOpen(x=>!x)}><Bell size={21}/>{unread>0&&<span className="absolute right-1 top-1 min-w-5 rounded-full bg-brand-600 px-1 text-center text-xs text-white">{unread}</span>}</button>}
    {(feed||open)&&<div role={feed?"region":"dialog"} aria-label="Notifications" className={feed?"rounded-2xl border border-line bg-white p-5":"fixed inset-x-3 top-16 z-50 max-h-[70vh] overflow-y-auto [overflow-wrap:anywhere] sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96 rounded-xl border border-line bg-white p-4 shadow-pop"}><div className="flex items-center justify-between"><h2 className="font-bold">{feed?"Latest notifications":"Notifications"}</h2>{unread>0&&<button className="text-sm font-semibold text-brand-700" onClick={()=>void mark()}>Mark all read</button>}</div>{loading?<InlineLoader label="Loading notifications…"/>:error?<p role="alert" className="mt-4 text-sm text-red-700">Notifications are temporarily unavailable. <button onClick={()=>void refresh()} className="underline">Retry</button></p>:items.length?<div className="mt-3 grid gap-1">{items.map(n=><div key={n.id} className={"rounded-lg p-3 text-sm "+(!n.isRead?"bg-brand-50":"")}><div className="flex gap-2"><div className="min-w-0 flex-1"><p className="font-semibold">{n.title}</p><p>{n.message}</p><time className="text-xs text-muted">{new Date(n.created).toLocaleString()}</time></div>{!n.isRead&&<button aria-label="Mark notification as read" className="p-1 text-brand-700" onClick={()=>void mark(n.id)}><CheckCheck size={16}/></button>}</div>{n.relatedBookingId&&<Link onClick={()=>{if(!n.isRead) void mark(n.id);setOpen(false)}} className="mt-1 inline-block font-semibold text-brand-700" href={href+"/"+n.relatedBookingId}>Open booking</Link>}</div>)}</div>:<p className="mt-4 text-sm text-muted">You have no notifications.</p>}</div>}
  </div>;
}
