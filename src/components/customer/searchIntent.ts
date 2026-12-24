import type {FormEvent} from "react";

// Carry a single submission across both native and Next form navigation.
// Only an opaque nonce is stored, never a location or provider content.
export function submitDiscovery(event:FormEvent<HTMLFormElement>){
  const input=event.currentTarget.querySelector<HTMLInputElement>("input[name=searchId]");
  if(!input) return;
  input.value="";
  try {
    const id=crypto.randomUUID();
    sessionStorage.setItem("mechnow:discovery",id);
    input.value=id;
  } catch { /* Storage unavailable: keep regular discovery working. */ }
}

export function consumeSearch(id:string){
  try {
    if(!id || sessionStorage.getItem("mechnow:discovery")!==id) return false;
    sessionStorage.removeItem("mechnow:discovery");
    return true;
  } catch { return false; }
}
