"use client";
import { useEffect, useState } from "react";
import { MapPin, Navigation, Phone } from "lucide-react";
import {consumeSearch} from "./searchIntent";
import type { ExternalListing,GoogleShop } from "@/lib/external-listing";

type Reply={providers?:{osm:string};externalMechanics:ExternalListing[];radius:number;enabled:boolean};
const empty:ExternalListing[]=[];
const noPlaces:GoogleShop[]=[];
export function useExternal(q:Record<string,string>,hasOrigin:boolean,google=false){
  const params=new URLSearchParams();
  for(const k of ["location","range","type","service"]) if(q[k]) params.set(k,q[k]);
  const url=hasOrigin && !q.rating && !q.mechanic ? "/api/external-mechanics?"+params : "";
  const eligible=google && (!q.type || q.type==="Car") && (!q.service || q.service==="General Repair");
  const id=q.searchId || "";
  const key=url+"#"+id;
  const [state,set]=useState<{key:string;data?:Reply;places?:GoogleShop[]}>();
  useEffect(()=>{
    if(!url) return;
    const controller=new AbortController();
    const options:RequestInit={signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"};
    const timer=setTimeout(async()=>{
      const submitted=consumeSearch(id);
      if(eligible && submitted){
        try{
          const endpoint=new URL(url,window.location.origin);
          const response=await fetch(endpoint.pathname+endpoint.search,{...options,method:"POST",
            cache:"no-store",headers:{"X-MechNow-Search":"places"}});
          if(response.ok){
            const data=await response.json();
            if(data.status==="ok" && data.googlePlaces?.length){
              if(!controller.signal.aborted) set({key,places:data.googlePlaces});
              return;
            }
            if(data.providers){
              if(!controller.signal.aborted) set(data.providers.osm==="unavailable"?{key}:{key,data});
              return;
            }
          }
        }catch{ /* Continue with independent OSM discovery. */ }
      }
      if(controller.signal.aborted) return;
      try{
        const response=await fetch(url,options);
        if(!response.ok) throw new Error("External search failed");
        const data:Reply=await response.json();
        if(!controller.signal.aborted) set(data.providers?.osm==="unavailable"?{key}:{key,data});
      }catch{
        if(!controller.signal.aborted) set({key});
      }
    },150);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[url,key,eligible,id]);
  const current=state?.key===key ? state : undefined;
  return {rows:current?.data?.externalMechanics || empty,places:current?.places || noPlaces,
    pending:!!url && !current,failed:!!current && !current.data && !current.places,
    active:!!current?.data?.enabled,radius:current?.data?.radius};
}

export function ExternalCard({item,active,focus}:{item:ExternalListing;active:boolean;focus:()=>void}) {
  const {lat,lng}=item.coords;
  const directions="https://www.openstreetmap.org/directions?"+new URLSearchParams({to:lat+","+lng});
  const action="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line px-3 font-semibold text-brand-700 hover:bg-brand-50";
  return <article id={"shop-"+item.id} className={"space-y-3 rounded-2xl border border-line bg-white p-5 text-sm shadow-card "+(active?"ring-2 ring-amber-500":"")}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="rounded-full bg-amber-100 px-3 py-1 font-semibold text-amber-950">OpenStreetMap Listing</span>
      <span>{item.km.toFixed(1)} km away</span>
    </div>
    <h2 className="break-words text-lg font-bold"><button className="text-left" onClick={focus}>{item.name || item.category}</button></h2>
    <p>{item.name && item.category+" · "}OpenStreetMap</p>
    {item.address && <p className="break-words">{item.address}</p>}
    <p className="break-words text-muted">{item.hours || "Hours not available"}</p>
    <p className="text-muted">Outside MechNow booking. Ratings and live availability unavailable.</p>
    {item.website && <a className="inline-block text-brand-700 underline" target="_blank" rel="noopener noreferrer nofollow" href={item.website}>Business website</a>}
    {!item.phones.length && <p>Phone number not publicly available.</p>}
    <div className="flex flex-wrap gap-2">
      {item.phones.map(phone=><a key={phone} className={action} href={"tel:"+phone}><Phone size={16}/>Call Now {phone}</a>)}
      <a href={directions} className={action} target="_blank" rel="noopener noreferrer"><Navigation size={16}/>Get Directions</a>
      <button type="button" className={action} onClick={focus}><MapPin size={16}/>View on Map</button>
    </div>
  </article>;
}
