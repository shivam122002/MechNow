"use client";
import { SectionLoader, InlineLoader } from "@/components/ui/Loader";
import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { LocateFixed, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LocationDetails } from "@/lib/booking-location";

const PinMap = dynamic(()=>import("./ServiceMap"), {
  ssr:false, loading:()=> <SectionLoader label="Loading map…"/>,
});
type Pin = {lat:number;lng:number};

export function ServiceLocation({address,center}:{address:string;center:Pin|null}) {
  const [text,setText] = useState(address ?? "");
  const [search,setSearch] = useState("");
  const [suggestions,setSuggestions] = useState<Array<{lat:number;lon:number;formattedAddress:string;locality?:string;city?:string;state?:string;postalCode?:string;landmark?:string}>>([]);
  const [locationData,setLocationData] = useState<LocationDetails|null>(null);
  const [pin,setPin] = useState<Pin|null>(null);
  const [show,setShow] = useState(false);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [scheduled,setScheduled] = useState(false);
  const pending = useRef(0);
  const coordinates = pin && pin.lat.toFixed(6)+","+pin.lng.toFixed(6);

  async function reverse(value:Pin) {
    setBusy(true); setNotice("Resolving a readable address…");
    try { const r=await fetch(`/api/geocoding?mode=reverse&lat=${value.lat}&lon=${value.lng}`); const data=await r.json(); const item=data.results?.[0]; if(!r.ok || !item) throw new Error(); setText(item.formattedAddress); setLocationData(item); setNotice(""); }
    catch { setNotice("We could not resolve this location. Enter a nearby landmark or address manually."); }
    finally { setBusy(false); }
  }
  async function searchAddress() {
    if (search.trim().length<3) return setNotice("Enter at least 3 characters to search.");
    setBusy(true); setNotice("Searching addresses…");
    try { const r=await fetch(`/api/geocoding?mode=search&q=${encodeURIComponent(search.trim())}`); const data=await r.json(); if(!r.ok) throw new Error(); setSuggestions(data.results ?? []); setNotice(data.results?.length ? "Choose a matching address." : "No matching addresses found."); }
    catch { setNotice("Address search is temporarily unavailable. You can enter the address manually."); }
    finally { setBusy(false); }
  }
  function choose(item:typeof suggestions[number]) { const value={lat:Number(item.lat), lng:Number(item.lon)}; pending.current++; setPin(value); setText(item.formattedAddress); setLocationData(item); setSuggestions([]); setNotice(""); setShow(true); }

  function select(value:Pin|null) {
    pending.current++;
    setBusy(false);
    setPin(value);
    setNotice("");
  }
  function locate() {
    if (!navigator.geolocation) return setNotice("GPS unavailable. Enter the address or select a pin.");
    const token = ++pending.current;
    setBusy(true);
    setNotice("Finding your location…");
    navigator.geolocation.getCurrentPosition(({coords})=>{
      if (pending.current !== token) return;
      const value={lat:coords.latitude,lng:coords.longitude};
      select(value);
      void reverse(value);
      setShow(true);
    },error=>{
      if (pending.current !== token) return;
      setBusy(false);
      setNotice((error.code===1 ? "Location permission denied." : error.code===3 ? "Location timed out." :
        "Location unavailable.")+" Enter an address or select a pin.");
    },{timeout:10000,enableHighAccuracy:true});
  }

  return <>
    <fieldset className="min-w-0 space-y-3 rounded-xl border border-line p-4">
      <legend className="px-1 font-bold">Service location</legend>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="soft" disabled={busy} onClick={locate}><LocateFixed size={16}/>Use current location</Button>
        <Button type="button" variant="outline" aria-expanded={show} onClick={()=>setShow(!show)}>
          <MapPin size={16}/>{show ? "Hide map" : "Choose on map"}
        </Button>
      </div>
      {busy ? <InlineLoader label={notice}/> : notice && <p role="status">{notice}</p>}
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <label className="block">Search area, landmark, street, city or postal code
          <input className="field" value={search} onChange={e=>setSearch(e.target.value)} placeholder="e.g. Railway Station, Mandsaur" maxLength={120}/>
        </label>
        <Button type="button" variant="outline" disabled={busy} onClick={()=>void searchAddress()}>Search address</Button>
      </div>
      {suggestions.length>0 && <ul className="grid gap-1 rounded-xl border border-line bg-white p-2" aria-label="Address suggestions">{suggestions.map(item=><li key={`${item.lat}-${item.lon}`}><button type="button" className="w-full rounded-lg p-3 text-left text-sm hover:bg-brand-50" onClick={()=>choose(item)}><MapPin size={15} className="mr-2 inline text-brand-700"/>{item.formattedAddress}</button></li>)}</ul>}
      {show && <PinMap center={center} pin={pin} select={value=>{select(value);void reverse(value);}}/>}
      {coordinates && <>
        <input type="hidden" name="servicePoint" value={coordinates}/>
        <p className="text-sm">Location selected <button type="button" className="p-2 font-semibold text-brand-700" onClick={()=>{select(null);setLocationData(null);}}>Change location</button></p>
        <input type="hidden" name="locationData" value={locationData ? JSON.stringify(locationData) : ""}/>
      </>}
      <label className="block" htmlFor="booking-service-address">Service street / landmark address
        <input className="field" name="address" id="booking-service-address" value={text} onChange={e=>{setText(e.target.value);setLocationData(null)}}
          ref={input=>{input?.setCustomValidity(busy ? "Wait for your location before sending." : "");}}
          required maxLength={240} placeholder="Street, landmark and city"/>
      </label>
      <div className="break-words rounded-xl bg-brand-50 p-3 text-sm">
        <strong>Address preview</strong>
        <p>{text.trim() || "Enter the service address above."}</p>
        <p className="mt-1">Shared with your mechanic during active service only.</p>
      </div>
      {coordinates && <label htmlFor="booking-pin-confirm" key={coordinates+text} className="flex items-start gap-2">
        <input type="checkbox" id="booking-pin-confirm" name="confirmPin" value="yes" required/>
        Confirm GPS pin matches address
      </label>}
    </fieldset>
    <fieldset className="flex min-w-0 flex-wrap gap-4">
      <legend className="mb-2 font-bold">Service timing</legend>
      <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-4 py-2.5 has-checked:border-brand-600 has-checked:bg-brand-50"><input type="radio" name="timing" value="now" checked={!scheduled} onChange={()=>setScheduled(false)}/> Now</label>
      <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-line px-4 py-2.5 has-checked:border-brand-600 has-checked:bg-brand-50"><input type="radio" name="timing" value="scheduled" checked={scheduled} onChange={()=>setScheduled(true)}/> Scheduled</label>
      {scheduled && <label className="w-full min-w-0">Requested date and time (IST)
        <input type="datetime-local" className="field min-w-0" name="scheduledAt" required/>
        <span className="text-sm text-muted">Choose a future time. Your mechanic must accept the request.</span>
      </label>}
    </fieldset>
  </>;
}
