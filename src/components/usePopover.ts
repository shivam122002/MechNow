"use client";
import {useEffect,useRef} from "react";

export function usePopover<T extends HTMLElement>(close?:()=>void){
  const root=useRef<T>(null);
  useEffect(()=>{
    const element=root.current;
    if(!element)return;
    function dismiss(restore:boolean){
      if(!element)return;
      const trigger=element.querySelector<HTMLElement>("summary,button[aria-expanded]");
      const active=element instanceof HTMLDetailsElement?element.open:trigger?.getAttribute("aria-expanded")==="true";
      if(!active)return;
      if(element instanceof HTMLDetailsElement)element.open=false;
      else close?.();
      if(restore)trigger?.focus();
    }
    function outside(e:Event){
      if(e.target instanceof Node&&!element?.contains(e.target))dismiss(false);
    }
    function escape(e:KeyboardEvent){if(e.key==="Escape")dismiss(true)}
    document.addEventListener("pointerdown",outside);
    document.addEventListener("focusin",outside);
    document.addEventListener("keydown",escape);
    return ()=>{
      document.removeEventListener("pointerdown",outside);
      document.removeEventListener("focusin",outside);
      document.removeEventListener("keydown",escape);
    };
  },[close]);
  return root;
}
