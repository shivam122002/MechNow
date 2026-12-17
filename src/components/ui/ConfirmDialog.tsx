"use client";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
export function ConfirmDialog({open,title,description,confirmLabel="Confirm",danger=false,onConfirm,onCancel}:{open:boolean;title:string;description:string;confirmLabel?:string;danger?:boolean;onConfirm:()=>void;onCancel:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=ref.current;if(!d)return;if(open&&!d.open){if(typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "")}if(!open&&d.open){if(typeof d.close === "function") d.close(); else d.removeAttribute("open")}},[open]);
 return <dialog ref={ref} aria-labelledby="confirm-title" aria-describedby="confirm-description" onCancel={e=>{e.preventDefault();onCancel()}} onClose={onCancel} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-white p-0 text-ink shadow-pop backdrop:bg-slate-950/50"><div className="space-y-4 p-6"><h2 id="confirm-title" className="text-xl font-bold">{title}</h2><p id="confirm-description" className="text-sm text-muted">{description}</p><div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={onCancel}>Cancel</Button><Button type="button" variant={danger?"danger":"primary"} onClick={onConfirm}>{confirmLabel}</Button></div></div></dialog>;
}
