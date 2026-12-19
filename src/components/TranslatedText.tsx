"use client";
import {useEffect,useRef,useState} from "react";
import {isLanguage,languages,type Language} from "@/lib/languages";

type Result={status:"original"|"failed"|"processing"}|{status:"completed";source:Language;result:string};

export function TranslatedText({booking,message,text}:{booking:string;message?:number;text:string}){
  const root=useRef<HTMLSpanElement>(null);
  const [data,setData]=useState<Result>({status:"original"});
  const [original,setOriginal]=useState(false);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(35000)]);
    let timer:ReturnType<typeof setTimeout>;
    async function load(retry:boolean){
      setData({status:"processing"});
      try{
        const response=await fetch("/api/bookings/"+booking+"/translation",{
          method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,retry}),signal
        });
        if(!response.ok) throw new Error();
        const value=await response.json();
        if(controller.signal.aborted) return;
        if(value.status==="processing") timer=setTimeout(()=>void load(false),2000);
        else if(value.status==="completed" && isLanguage(value.source) && typeof value.result==="string" && value.result.trim()) setData(value);
        else setData({status:value.status==="original"?"original":"failed"});
      }catch{if(!controller.signal.aborted) setData({status:"failed"});}
    }
    // Only translate visible history, including when the chat is expanded later.
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){
        observer.disconnect();
        void load(attempt>0);
      }
    });
    if(root.current) observer.observe(root.current);
    return ()=>{observer.disconnect();controller.abort();clearTimeout(timer);};
  },[booking,message,attempt]);
  return <span ref={root} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
    {data.status==="completed" && !original ? data.result : text}
    <span role="status" className="block text-xs text-muted">
      {data.status==="processing" && "Translating…"}
      {data.status==="completed" && <>Machine translated from {languages[data.source]}{" "}
        <button type="button" className="min-h-9 font-semibold text-brand-700 underline" onClick={()=>setOriginal(!original)}>
          {original?"View translation":"View original"}
        </button></>}
      {data.status==="failed" && <>Translation unavailable.{" "}
        <button type="button" className="min-h-9 font-semibold text-brand-700 underline" onClick={()=>setAttempt(n=>n+1)}>Retry</button></>}
    </span>
  </span>;
}
