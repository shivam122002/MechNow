"use client";
import { ButtonLoader } from "@/components/ui/Loader";
import { useRouter } from "next/navigation";
import { createAuthClient } from "better-auth/react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Button } from "@/components/ui/button";
export function Logout() {
  const router = useRouter();
  const [open,setOpen]=useState(false),[pending,setPending]=useState(false),[state,setState]=useState<"PENDING"|"BLOCKED">(),[target,setTarget]=useState("/customer/bookings");
  const [failed,setFailed]=useState(false);
  async function begin(confirm=false){if(pending)return;setPending(true);setFailed(false);try{const r=await fetch("/api/presence/logout/check",{signal:AbortSignal.timeout(12000),cache:"no-store",credentials:"include"});if(!r.ok)throw new Error();const d=await r.json();if(d.state==="BLOCKED"){setState("BLOCKED");setTarget(d.role==="MECHANIC"&&d.bookingId?`/mechanic/bookings/${d.bookingId}`:"/customer/bookings/"+(d.bookingId??""));setOpen(true);return;}if(!confirm&&d.state==="PENDING"){setState("PENDING");setOpen(true);return;}await finish();}catch{setFailed(true);}finally{setPending(false);}}
  async function finish(){const r=await fetch("/api/presence/logout",{signal:AbortSignal.timeout(12000),method:"POST",credentials:"include",cache:"no-store",keepalive:true});if(!r.ok)throw new Error();const result=await createAuthClient().signOut();if(result.error)throw new Error();router.replace("/login");}
  return (
    <>{failed&&<p role="alert">Could not confirm logout. Check your connection and try again.</p>}<button
      className="block w-full text-left"
      onClick={()=>void begin()} disabled={pending} aria-busy={pending}
    >
      {pending?<><ButtonLoader/> Checking…</>:"Log out"}
    </button><ConfirmDialog open={open&&state==="PENDING"} title="Active service request" description="Your service request is still waiting for a mechanic. Logging out will not cancel your request, but you may miss important updates. Do you still want to log out?" confirmLabel="Logout anyway" onCancel={()=>setOpen(false)} onConfirm={()=>{setOpen(false);void begin(true);}}/><div role="dialog" aria-modal="true" aria-labelledby="logout-blocked-title" className={open&&state==="BLOCKED"?"fixed inset-0 z-[100] grid place-items-center bg-slate-950/50 p-4":"hidden"}><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-pop"><h2 id="logout-blocked-title" className="text-xl font-bold">Ongoing service</h2><p className="mt-2 text-sm text-muted">Your roadside assistance service is active. Please stay logged in to receive updates and complete the service.</p><Button className="mt-5 w-full" onClick={()=>{setOpen(false);router.push(target)}}>Continue to service</Button></div></div></>
  );
}
