"use client";
import { SectionLoader } from "@/components/ui/Loader";
import {useEffect,useRef,useState} from "react";
import Image from "next/image";
import {Button} from "@/components/ui/button";

export function DocumentPreview({name,url}:{name:string;url:string}){
  const modal=useRef<HTMLDialogElement>(null);
  const [open,setOpen]=useState(false);
  const [file,setFile]=useState<{src:string;pdf:boolean}>();
  const [error,setError]=useState(false);
  const [zoom,setZoom]=useState(false);
  useEffect(()=>{
    if(!open)return;
    const controller=new AbortController();
    let src="";
    async function load(){
      const response=await fetch(url,{cache:"no-store",signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])});
      if(!response.ok) throw new Error();
      const bytes=new Uint8Array(await response.arrayBuffer());
      if(controller.signal.aborted)return;
      const header=Array.from(bytes.slice(0,8),n=>n.toString(16).padStart(2,"0")).join("");
      const type=header.startsWith("255044462d")?"application/pdf":header.startsWith("ffd8ff")?"image/jpeg":header==="89504e470d0a1a0a"?"image/png":"";
      if(!type) throw new Error();
      src=URL.createObjectURL(new Blob([bytes],{type}));
      setFile({src,pdf:type==="application/pdf"});
    }
    void load().catch(()=>{if(!controller.signal.aborted)setError(true)});
    return ()=>{controller.abort();if(src)URL.revokeObjectURL(src)};
  },[url,open]);
  return <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-3">
    <strong className="mr-auto">{name}</strong>
    <Button variant="outline" onClick={()=>{setOpen(true);modal.current?.showModal()}}>Preview Inline</Button>
    <a className="font-semibold text-brand-700" href={url}>Download {name}</a>
    <dialog ref={modal} aria-label={name+" document"} className="m-auto w-[94vw] max-w-4xl rounded-2xl p-5 backdrop:bg-slate-950/60"
      onClose={()=>{setOpen(false);setFile(undefined);setZoom(false);setError(false)}}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="mr-auto font-bold">{name} document</h2>
        {file&&!file.pdf&&<Button variant="outline" aria-pressed={zoom} onClick={()=>setZoom(!zoom)}>Zoom</Button>}
        <Button onClick={()=>modal.current?.close()}>Close</Button>
      </div>
      {error?<p role="alert">Preview unavailable. Close this window to download the document.</p>:
        !file?<SectionLoader label="Loading document…"/>:file.pdf?
        <iframe title={name+" PDF"} src={file.src} className="h-[68vh] w-full"/>:
        <div className="max-h-[68vh] overflow-auto"><Image unoptimized src={file.src} alt={name+" document"} width={1200} height={900}
          onError={()=>setError(true)} className={zoom?"h-auto w-[180%] max-w-none":"max-h-[65vh] w-full object-contain"}/></div>}
    </dialog>
  </div>;
}
