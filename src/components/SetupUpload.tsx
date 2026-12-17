"use client";
import {useEffect,useState} from "react";
import {FileText,UserRound,Upload} from "lucide-react";
import Image from "next/image";

export function SetupUpload({name,label,saved}:{name:string;label:string;saved:boolean}){
  const photo=name==="photo";
  const [filename,setFilename]=useState("");
  const [preview,setPreview]=useState("");
  const [error,setError]=useState("");
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview]);
  const accept=photo?"image/jpeg,image/png":"image/jpeg,image/png,application/pdf";
  const Icon=photo?UserRound:FileText;
  return <div className="min-w-0">
    <label className="flex cursor-pointer flex-wrap items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-canvas p-4 focus-within:ring-2 focus-within:ring-brand-600">
      {preview?<Image src={preview} unoptimized width={48} height={48} alt="" className="size-12 rounded-full object-cover"/>:
        <Icon size={48} className="rounded-full bg-brand-50 p-3 text-brand-700"/>}
      <span className="min-w-28 flex-1">{label}{photo?" (optional)":""}
        <span className="mt-1 block text-xs font-normal text-muted">{filename||(saved?"Already uploaded":(photo?"JPG or PNG":"JPG, PNG or PDF")+" · Up to 1 MB")}</span>
      </span>
      <input type="file" className="sr-only" name={name} aria-label={label} required={!photo&&!saved} accept={accept}
        aria-invalid={!!error} aria-describedby={error?name+"-error":undefined}
        onChange={e=>{
          const file=e.target.files?.[0];
          const issue=file && (file.size>1000000||!accept.split(",").includes(file.type))?"Select a supported file up to 1 MB.":"";
          e.target.setCustomValidity(issue);
          setError(issue);
          setFilename(file?.name||"");
          setPreview(photo&&file&&!issue?URL.createObjectURL(file):"");
        }}/>
      <span className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm text-brand-700"><Upload size={16}/>{filename||saved?"Replace":photo?"Choose photo":"Choose file"}</span>
    </label>
    {error&&<p role="alert" id={name+"-error"}>{error}</p>}
  </div>;
}
