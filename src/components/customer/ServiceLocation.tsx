"use client";
import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { LocateFixed, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

const PinMap = dynamic(()=>import("./ServiceMap"), {
  ssr:false, loading:()=> <p role="status">Loading map…</p>,
});
type Pin = {lat:number;lng:number};

export function ServiceLocation({address,center}:{address:string;center:Pin|null}) {
  const [text,setText] = useState(address ?? "");
  const [pin,setPin] = useState<Pin|null>(null);
  const [show,setShow] = useState(false);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [scheduled,setScheduled] = useState(false);
  const pending = useRef(0);
  const coordinates = pin && pin.lat.toFixed(6)+","+pin.lng.toFixed(6);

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
      select({lat:coords.latitude,lng:coords.longitude});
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
      {notice && <p role="status">{notice}</p>}
      {show && <PinMap center={center} pin={pin} select={select}/>}
      {coordinates && <>
        <input type="hidden" name="servicePoint" value={coordinates}/>
        <p className="break-all text-sm">Pin · {coordinates} <button type="button" className="p-2 font-semibold text-brand-700" onClick={()=>select(null)}>Remove pin</button></p>
      </>}
      <label className="block">Service address
        <input className="field" name="address" value={text} onChange={e=>setText(e.target.value)}
          ref={input=>{input?.setCustomValidity(busy ? "Wait for your location before sending." : "");}}
          required maxLength={100} placeholder="Street, landmark and city"/>
      </label>
      <div className="break-words rounded-xl bg-brand-50 p-3 text-sm">
        <strong>Address preview</strong>
        <p>{text.trim() || "Enter the service address above."}</p>
        <p className="mt-1">Shared with your mechanic during active service only.</p>
      </div>
      {coordinates && <label key={coordinates+text} className="flex items-start gap-2">
        <input type="checkbox" name="confirmPin" value="yes" required/>
        The pin matches this service address.
      </label>}
    </fieldset>
    <fieldset className="flex min-w-0 flex-wrap gap-4">
      <legend className="mb-2 font-bold">Service timing</legend>
      <label><input type="radio" name="timing" value="now" checked={!scheduled} onChange={()=>setScheduled(false)}/> Now</label>
      <label><input type="radio" name="timing" value="scheduled" checked={scheduled} onChange={()=>setScheduled(true)}/> Scheduled</label>
      {scheduled && <label className="w-full min-w-0">Requested date and time (IST)
        <input type="datetime-local" className="field min-w-0" name="scheduledAt" required/>
        <span className="text-sm text-muted">Choose a future time. Your mechanic must accept the request.</span>
      </label>}
    </fieldset>
  </>;
}
