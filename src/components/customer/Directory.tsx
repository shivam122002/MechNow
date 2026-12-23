"use client";
import Form from "next/form";
import { SectionLoader } from "@/components/ui/Loader";
import dynamic from "next/dynamic";
import {useSyncExternalStore,useMemo,useRef,useState} from "react";
import {BadgeCheck, MapPin} from "lucide-react";
import {categories} from "@/lib/catalog";
import {Button,LinkButton} from "@/components/ui/button";
import {Locate} from "./Locate";
import {BookingDrawer} from "./BookingDrawer";
import {point} from "@/lib/distance";

const CoverageMap=dynamic(()=>import("./CoverageMap"),{ssr:false,loading:()=> <SectionLoader label="Loading map…"/>});
export type Shop={
  id:string;name:string;average:number|null;reviewCount:number;radius:number|null;
  coords:{lat:number;lng:number}|null;km:number|null;
  options:{name:string;types:string[];price:number|null}[];
};
export type Car={id:string;registration:string;type:string|null};

function watchDesktop(update: () => void) {
  const media = window.matchMedia("(min-width: 64rem)");
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}
export function Directory({q,list,garage,address,services}:{
  q:Record<string,string>;list:Shop[];garage?:Car[];address:string;services:string[]
}){
  const queryKey = JSON.stringify(q);
  const [previous,setPrevious]=useState(queryKey);
  const [selected,select]=useState("");
  const customer=useMemo(()=>point(q.location||""),[q.location]);
  const [booking,book]=useState(garage ? list.find(m=>m.id===q.mechanic):undefined);
  const desktop = useSyncExternalStore(watchDesktop, () => window.matchMedia("(min-width: 64rem)").matches, () => false);
  const [map,showMap]=useState(false);
  const [sort,setSort]=useState("Nearest");
  const sheet=useRef<HTMLDialogElement>(null);
  const filters=[["service","Service",services],["type","Vehicle",categories],["range","Max km",["5","10","20","50"]],["rating","Min rating",["3","4","4.5","5"]]] as const;
  const count=filters.filter(([key])=>q[key]).length;
  const path = garage ? "/customer/find" : "/find-mechanic";
  if (previous !== queryKey) {
    setPrevious(queryKey);
    select("");
    book(garage ? list.find(m=>m.id===q.mechanic):undefined);
  }
  const clear=(count || q.location || q.mechanic) ? <LinkButton variant="ghost" href={path}>Clear filters</LinkButton>:null;
  const fields=filters.map(([key,label,values])=><label key={key}>{label}
    <select className="field" name={key} defaultValue={q[key]||""}><option value="">Any</option>
      {values.map(v=><option key={v}>{v}</option>)}
    </select>
  </label>);
  const results=sort==="Highest Rated"?[...list].sort((a,b)=>(b.average??0)-(a.average??0)):list;
  return <div className="min-w-0 space-y-4">
    <div className="rounded-2xl border border-line bg-white p-4 text-sm shadow-card">
      <Form action={path} key={"desktop"+queryKey} className="hidden items-start gap-3 lg:grid lg:grid-cols-[1.6fr_repeat(4,minmax(0,1fr))_auto]">
        <Locate query={q}/>{fields}
        <div className="pt-6"><Button type="submit">Apply</Button>{clear}</div>
      </Form>
      <Form action={path} key={"mobile"+queryKey} className="grid grid-cols-[1fr_auto] items-start gap-2 lg:hidden">
        <Locate query={q}/>
        <Button type="button" variant="outline" className="mt-6" onClick={()=>sheet.current?.showModal()}>Filters ({count})</Button>
        <dialog ref={sheet} aria-label="Search filters" className="fixed inset-x-0 top-auto bottom-0 m-0 w-full max-w-none rounded-t-2xl p-5 backdrop:bg-slate-950/40">
          <div className="grid gap-4">{fields}<Button type="submit">Apply filters</Button>
            <Button type="button" variant="outline" onClick={()=>sheet.current?.close()}>Close</Button></div>
        </dialog>
        <div className="col-span-2 flex gap-2"><Button className="flex-1" type="submit">Search</Button>{clear}</div>
      </Form>
    </div>
    {q.range && !q.location?.match(/^-?[\d.]+,-?[\d.]+$/) && <p role="status">Select an address or use current location to filter by distance.</p>}
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <strong role="status">{list.length} online {list.length===1?"mechanic":"mechanics"}</strong>
      <select aria-label="Sort by" className="field !w-auto" value={sort} onChange={e=>setSort(e.target.value)}>
        <option value="Nearest">{point(q.location||"")?"Nearest":"Default order"}</option><option>Highest Rated</option>
      </select>
      <div className="flex w-full rounded-xl bg-slate-100 p-1 lg:hidden">
        {["List","Map"].map((label,i)=><button key={label} aria-pressed={map===!!i} className="min-h-11 flex-1 rounded-lg aria-pressed:bg-white aria-pressed:font-bold aria-pressed:text-brand-700" onClick={()=>showMap(!!i)}>{label}</button>)}
      </div>
    </div>
    {!list.length ? <div className="rounded-2xl border border-line bg-white p-6 text-center"><MapPin className="mx-auto text-brand-700"/>
      <h2 className="font-bold">{q.mechanic?"This mechanic is currently unavailable":"No mechanics are currently available in this area."}</h2>Try another area or broaden your filters. {clear}</div>:
    <div className="grid items-start gap-6 lg:grid-cols-12">
      <div className={(map?"hidden ":"")+"space-y-4 lg:col-span-6 lg:block xl:col-span-5"}>
        {results.map(m=><Result key={m.id} m={m} active={selected===m.id} highlight={()=>select(m.id)} book={garage?()=>book(m):undefined}/>)}
      </div>
      <aside className={(map?"":"hidden ")+"relative h-[60dvh] overflow-hidden rounded-2xl border border-line bg-brand-50 lg:sticky lg:top-20 lg:col-span-6 lg:block lg:h-[calc(100dvh-11rem)] lg:min-h-[420px] xl:col-span-7"}>
        {(desktop || map) && <CoverageMap list={list} customer={customer} manual={q.source==="manual"} selected={selected} visible={map} choose={id=>{
          select(id);showMap(false);
          requestAnimationFrame(()=>document.getElementById("shop-"+id)?.scrollIntoView({block:"center"}));
        }}/>}
      </aside>
    </div>}
    {booking && garage && <BookingDrawer shop={booking} garage={garage} address={address} close={()=>book(undefined)}/>}
  </div>;
}

function Result({m,active,highlight,book}:{m:Shop;active:boolean;highlight:()=>void;book? :()=>void}){
  const [expanded,expand]=useState(false);
  const prices=m.options.flatMap(o=>o.price?[o.price]:[]);
  return <article id={"shop-"+m.id} onMouseEnter={highlight} onFocus={highlight} onClick={highlight}
    className={"space-y-3 rounded-2xl border border-line bg-white p-5 text-sm shadow-card "+(active?"ring-2 ring-brand-600":"")}>
    <div className="flex items-start gap-3">
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-50 text-lg font-bold text-brand-700">{m.name.split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase()}</span>
      <div className="min-w-0"><h2 className="break-words text-lg font-bold"><button className="text-left" onClick={highlight}>{m.name}</button> <BadgeCheck aria-label="Verified" className="inline text-brand-600" size={19}/></h2>
        {m.average ? m.average.toFixed(1)+" / 5 · "+m.reviewCount+(m.reviewCount===1?" review":" reviews"):"No ratings yet"}</div>
      <span className="ml-auto rounded-full bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700">Online</span>
    </div>
    <p className="text-muted">{m.km===null?(m.coords?"Use current location for distance":"Service location unavailable"):m.km.toFixed(1)+" km away"}{m.radius?" · "+m.radius+" km coverage":""}</p>
    <div className="flex flex-wrap gap-2">{m.options.slice(0,expanded?undefined:4).map(o=><span key={o.name} className="rounded-lg bg-brand-50 px-2 py-1 text-brand-700">{o.name}</span>)}
      {m.options.length>4 && <button aria-expanded={expanded} onClick={()=>expand(!expanded)} className="font-semibold text-brand-700">{expanded?"Show less":"+"+(m.options.length-4)+" more"}</button>}</div>
    {!!prices.length && <p className="font-bold">From ₹{Math.min(...prices)}</p>}
    <div className="grid grid-cols-2 gap-2">
      <LinkButton className="!px-2" variant="outline" href={"/mechanics/"+encodeURIComponent(m.id)}>View Profile</LinkButton>
      {book?<Button onClick={book}>Book Now</Button>:<LinkButton href={"/customer/find?mechanic="+encodeURIComponent(m.id)}>Book Now</LinkButton>}
    </div>
  </article>;
}
