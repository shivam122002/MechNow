"use client";
import {useEffect,useRef,useState} from "react";
import {useRouter} from "next/navigation";
import {Button,LinkButton} from "@/components/ui/button";
import {ServiceChoice} from "./ServiceChoice";
import {ServiceLocation} from "./ServiceLocation";
import type {Shop,Car} from "./Directory";

export function BookingDrawer({shop,garage,address,close}:{
  shop:Shop;garage:Car[];address:string;close:()=>void
}){
  const drawer=useRef<HTMLDialogElement>(null);
  const [review,setReview]=useState<FormData|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const router=useRouter();
  const cars=garage.filter(c=>c.type && shop.options.some(o=>o.types.includes(c.type!)));
  const price=shop.options.find(o=>o.name===review?.get("service"))?.price;
  useEffect(()=>{drawer.current?.showModal()},[]);
  useEffect(()=>{drawer.current?.scrollTo(0,0);drawer.current?.querySelector("h2")?.focus()},[review]);

  async function send(){
    if(!review||busy) return;
    setBusy(true);setError("");
    try{
      const res=await fetch("/api/customer",{method:"POST",body:review});
      const data=await res.json();
      if(res.ok && data.id){
        router.replace("/customer/bookings/"+encodeURIComponent(data.id)+"?saved=book");
        return;
      }
      setError(data.error||"Request could not be sent. Check your details.");
    }catch{setError("Unable to confirm submission. Check My Bookings before retrying.")}
    setBusy(false);
  }
  return <dialog ref={drawer} onCancel={e=>{if(busy)e.preventDefault()}} onClose={close} aria-labelledby="request-title"
    className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-xl overscroll-contain bg-white px-5 text-left text-slate-800 backdrop:bg-slate-950/50">
    <header className="flex items-center justify-between gap-3 py-5">
      <div><p className="text-sm font-semibold text-brand-700">{review?"2 · Review":"1 · Booking details"}</p>
        <h2 tabIndex={-1} id="request-title" className="break-words text-xl font-bold">{shop.name}</h2></div>
      <Button variant="ghost" disabled={busy} onClick={()=>drawer.current?.close()}>Close</Button>
    </header>
    {!cars.length?<LinkButton href="/customer/vehicles">Add a compatible vehicle</LinkButton>:
    <form onSubmit={e=>{
      e.preventDefault();
      if(review)return;
      const data=new FormData(e.currentTarget);
      const time=data.get("scheduledAt");
      if(time && !(Date.parse(time+"+05:30")>Date.now())){
        setError("Select a future date and time in IST.");return;
      }
      setError("");setReview(data);
    }}>
      <div hidden={!!review}>
        <div className="grid gap-4">
          <input type="hidden" name="action" value="book"/>
          <input type="hidden" name="mechanic" value={shop.id}/>
          <ServiceChoice cars={cars} options={shop.options}/>
          <ServiceLocation address={address} center={shop.coords}/>
          <label>Problem<textarea name="problem" className="field" required minLength={3} maxLength={500}/></label>
        </div>
      </div>
      {review && <dl className="divide-y divide-line rounded-xl border border-line px-4">
        {Object.entries({
          Vehicle:cars.find(c=>c.id===review.get("id"))?.registration,
          Service:review.get("service"),
          Address:review.get("address"),
          Pin:review.has("servicePoint")?"Confirmed":"Address only",
          Timing:String(review.get("scheduledAt")||"").replace("T"," ")+(review.has("scheduledAt")?" IST":"Now"),
          Problem:review.get("problem"),
          Price:price?"From ₹"+price+" · Final estimate after inspection":"Estimate after inspection"
        }).map(([label,value])=><div key={label} className="py-3"><dt className="text-sm text-muted">{label}</dt><dd className="break-words font-semibold">{String(value)}</dd></div>)}
      </dl>}
      {error && <p role="alert" className="my-3 text-red-700">{error}</p>}
      <footer className="sticky bottom-0 mt-4 flex flex-wrap gap-2 border-t border-line bg-white pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {review?<><Button type="button" variant="outline" disabled={busy} onClick={()=>{setReview(null);setError("")}}>Back</Button>
          <Button type="button" className="flex-1" disabled={busy} onClick={send}>{busy?"Sending…":"Send Booking Request"}</Button></>:
          <Button type="submit" className="w-full">Review Request</Button>}
      </footer>
    </form>}
  </dialog>;
}
