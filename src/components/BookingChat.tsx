"use client";
import { WidgetBoundary } from "./errors/Recovery";
import { isLanguage, languages, type Language } from "@/lib/languages";
import { TranslatedText } from "./TranslatedText";
import { InlineLoader } from "@/components/ui/Loader";
import { useEffect, useRef, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { io } from "socket.io-client";

type Message = {id:number; mine:boolean; created:string; body:string};
type Page = {language?:Language;messages:Message[]; more:boolean; canSend:boolean};

export function JobChat({id,translate=false}:{id:string;translate?:boolean}) {
  const [open,setOpen] = useState(false);
  return <div>
    <button type="button" aria-expanded={open} className="flex min-h-11 items-center gap-2 font-semibold text-brand-700"
      onClick={()=>setOpen(!open)}><MessageCircle size={18}/>{open ? "Close messages" : "Customer messages"}</button>
    {open && <BookingChat translate={translate} key={id} id={id}/>}
  </div>;
}

export function BookingChat(props:Parameters<typeof BookingChatContent>[0]){
  return <WidgetBoundary label="Messages"><BookingChatContent {...props}/></WidgetBoundary>;
}
function BookingChatContent({id,translate=false}:{id:string;translate?:boolean}) {
  const url = "/api/bookings/"+id+"/messages";
  const [language,setLanguage]=useState<Language>();
  const [history,setHistory] = useState<Message[]>([]);
  const [canSend,setCanSend] = useState<boolean>();
  const [more,setMore] = useState(false);
  const [loadingOlder,setLoadingOlder] = useState(false);
  const [error,setError] = useState("");
  const [failed,setFailed] = useState("");
  const [draft,setDraft] = useState("");
  const [sending,setSending] = useState(false);
  const [refresh,setRefresh] = useState(0);
  const last = useRef<number | undefined>(undefined);
  const retry = useRef<{body:string;clientId:string} | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const newest = history.at(-1)?.id;

  useEffect(()=>{
    const endpoint=process.env.NEXT_PUBLIC_SOCKET_IO_URL;
    if(!endpoint) return;
    const socket=io(endpoint,{withCredentials:true,timeout:6000,reconnection:true,reconnectionAttempts:8});
    socket.on("connect",()=>socket.timeout(5000).emit("booking:join",id,(err:unknown,ack?:{ok:boolean})=>{
      if(err||!ack?.ok)setError("Live messages unavailable. Polling continues.");
      else setRefresh(n=>n+1);
    }));
    // Use the authenticated cursor for sender identity and ordering, including reconnects.
    socket.on("booking:message",()=>setRefresh(n=>n+1));
    socket.on("connect_error",()=>setError("Realtime connection unavailable. Polling continues."));
    socket.on("disconnect",()=>setError("Realtime connection interrupted. Polling continues."));
    return ()=>{socket.emit("booking:leave",id);socket.disconnect();};
  },[id]);

  useEffect(()=>{
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  },[newest]);

  useEffect(()=>{
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      let delay = 4000;
      try {
        const after = last.current;
        const response = await fetch(url+(after === undefined ? "" : "?after="+after), {
          cache:"no-store",signal:AbortSignal.any([controller.signal,AbortSignal.timeout(6000)]),
        });
        if ([401,403,404].includes(response.status)) {
          last.current = undefined;
          setHistory([]); setCanSend(undefined); setMore(false);
          setError("Conversation unavailable. Check your sign-in and booking access.");
          return;
        }
        if (!response.ok) throw new Error();
        const data:Page = await response.json();
        if (controller.signal.aborted) return;
        if(typeof data.canSend!=="boolean" || !Array.isArray(data.messages)) throw new Error();
        if (after === undefined) setMore(data.more);
        else if (data.more) delay = 0;
        last.current = data.messages.at(-1)?.id ?? after ?? 0;
        setHistory(old=>after === undefined ? data.messages : old.concat(data.messages));
        if(isLanguage(data.language)) setLanguage(data.language);
        setCanSend(data.canSend);
        setError("");
      } catch {
        if (controller.signal.aborted) return;
        setError("Messages could not refresh. Reconnecting…");
        delay = 8000;
      }
      timer = setTimeout(poll,delay);
    }
    void poll();
    return ()=>{controller.abort();clearTimeout(timer);};
  },[url,refresh]);

  async function older() {
    setLoadingOlder(true);
    try {
      const response = await fetch(url+"?before="+history[0].id,{cache:"no-store",signal:AbortSignal.timeout(12000)});
      if (!response.ok) throw new Error();
      const data:Page = await response.json();
      setHistory(old=>old.length ? data.messages.concat(old) : old);
      setMore(data.more);
    } catch {setError("Could not load previous messages. Try again.");}
    finally {setLoadingOlder(false);}
  }

  async function send() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      if (retry.current?.body !== body) retry.current = {clientId:crypto.randomUUID(),body};
      const response = await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(retry.current),signal:AbortSignal.timeout(12000)});
      if (!response.ok) {
        setFailed((await response.json()).error || "Could not send message.");
        return;
      }
      retry.current = null;
      setDraft(""); setFailed("");
      setRefresh(n=>n+1);
    } catch {setFailed("Delivery unconfirmed. Retry to check or send this message.");}
    finally {setSending(false);}
  }

  return <div className="min-w-0 space-y-3 py-2 text-sm">
    {translate && language && <p className="text-xs text-muted">Incoming messages in {languages[language]} · Change in Profile Settings</p>}
    {more && history.length>0 && <Button variant="ghost" loading={loadingOlder} onClick={older}>Earlier messages</Button>}
    <div ref={log} role="log" aria-label="Booking messages" aria-live="polite"
      className="max-h-72 space-y-2 overflow-auto rounded-xl bg-canvas p-3">
      {canSend === undefined && !error && <InlineLoader label="Loading messages…"/>}
      {canSend !== undefined && !history.length && <p className="py-4 text-center text-muted">No messages yet.</p>}
      {history.map(m=><div key={m.id} className={"w-fit max-w-[85%] rounded-2xl px-3 py-2 "+
        (m.mine ? "ml-auto bg-brand-700 text-white" : "bg-white text-ink shadow-sm")}>
        <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{translate && !m.mine ? <TranslatedText key={language} booking={id} message={m.id} text={m.body}/> : m.body}</p>
        <time className="text-xs" dateTime={m.created}>{m.mine ? "You · " : ""}{new Date(m.created).toLocaleString("en-IN",{dateStyle:"short",timeStyle:"short"})}</time>
      </div>)}
    </div>
    {error && <p role="status">{error} <button type="button" className="underline" onClick={()=>setRefresh(n=>n+1)}>Retry</button></p>}
    {canSend === false && <p className="text-muted">Read-only. Messaging is open from acceptance until service ends.</p>}
    {canSend && <form className="space-y-2" onSubmit={e=>{e.preventDefault();void send();}}>
      <textarea aria-label="Booking message" className="field" placeholder="Write a message…" rows={2}
        value={draft} required maxLength={1000} disabled={sending}
        onChange={e=>{setDraft(e.target.value);setFailed("");}}/>
      {failed && <p role="alert">{failed}</p>}
      <Button type="submit" disabled={!draft.trim() || sending} loading={sending}>
        <Send size={16}/>{failed ? "Retry message" : "Send message"}
      </Button>
    </form>}
  </div>;
}
