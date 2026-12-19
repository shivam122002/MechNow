"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {languages} from "@/lib/languages";
import {Button} from "./ui/button";

export function LanguageSetting({initial,enabled}:{initial:string;enabled:boolean}){
  const [status,setStatus]=useState("");
  const router=useRouter();
  return <form className="space-y-2 border-y border-line py-4" onSubmit={async event=>{
    event.preventDefault();
    const body=new FormData(event.currentTarget);
    setStatus("saving");
    try{
      const response=await fetch("/api/profile",{method:"POST",body,signal:AbortSignal.timeout(10000)});
      if(!response.ok || !(await response.json()).saved) throw new Error();
      setStatus("saved");
      router.refresh();
    }catch{setStatus("failed");}
  }}>
    <input type="hidden" name="action" value="language"/>
    <label>Preferred language
      <select name="language" className="field" defaultValue={initial} onChange={()=>setStatus("")} disabled={status==="saving"}>
        {Object.entries(languages).map(([code,label])=><option key={code} value={code}>{label}</option>)}
      </select>
    </label>
    <p className="text-sm text-muted">{enabled?"Incoming booking text and messages use this language. Originals stay available.":"You can save your preference now. Automatic translation is disabled."}</p>
    <Button type="submit" variant="outline" loading={status==="saving"}>Save language</Button>
    {status==="saved" && <p role="status">Language saved.</p>}
    {status==="failed" && <p role="alert">Could not save your language. Please try again.</p>}
  </form>;
}
