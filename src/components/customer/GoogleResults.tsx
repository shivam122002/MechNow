"use client";
import type {GoogleShop} from "@/lib/external-listing";

export function GoogleResults({rows}:{rows:GoogleShop[]}){
  return <section aria-labelledby="places-heading" className="space-y-3 border-t border-line pt-5">
    <h2 id="places-heading" className="text-lg font-bold">Car repair on Google Maps ({rows.length})</h2>
    <p className="text-sm text-muted">Contact these businesses directly. MechNow booking is unavailable.</p>
    <div className="grid gap-4 md:grid-cols-2">
      {rows.map(shop=><GoogleCard key={shop.id} shop={shop}/>)}
    </div>
  </section>;
}

export function GoogleCard({shop}:{shop:GoogleShop}){
  const dest=new URLSearchParams({api:"1",destination:shop.address||shop.name,destination_place_id:shop.id.slice(7)});
  return <article className="space-y-3 rounded-2xl border border-line bg-white p-5 text-sm break-words">
    <p className="font-medium text-[#5e5e5e]"><span translate="no">Google Maps</span> Listing</p>
    <h3 className="text-lg font-bold">{shop.name}</h3>
    {shop.address && <p>{shop.address}</p>}
    {!!shop.hours?.length && <details><summary className="cursor-pointer">Opening hours</summary>
      {shop.hours.map(line=><p key={line}>{line}</p>)}</details>}
    <div className="flex flex-wrap gap-4 font-semibold text-brand-700 underline">
      {shop.phone && <a href={"tel:"+shop.phone}>Call Now {shop.phone}</a>}
      <a href={shop.url} target="_blank" rel="noreferrer">View on Google Maps</a>
      <a href={"https://www.google.com/maps/dir/?"+dest} target="_blank" rel="noreferrer">Get Directions</a>
    </div>
    {shop.credits.map((c,i)=>c.providerUri?<a key={i} href={c.providerUri} rel="noreferrer" target="_blank">{c.provider}</a>:<span key={i}>{c.provider}</span>)}
  </article>;
}
