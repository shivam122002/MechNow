"use client";
import {useState} from "react";

export function CopyId({value}:{value:string}){
  const [feedback,set]=useState("");
  return <button type="button" title={value} aria-label={"Copy ID "+value}
    className="min-h-10 text-left font-mono text-xs text-brand-700" onClick={async()=>{
      try{await navigator.clipboard.writeText(value);set("Copied");setTimeout(()=>set(""),2000)}
      catch{set(value)}
    }}><span aria-live="polite">{feedback||value.slice(0,10)+(value.length>10?"…":"")}</span></button>;
}
