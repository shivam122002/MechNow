"use client";
import { Crosshair, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function HeroSearch({ categories }: { categories: {id:string; name:string}[] }) {
  const [location, setLocation] = useState("");
  const [manual, setManual] = useState(false);
  function locate() {
    if (!navigator.geolocation) return setManual(true);
    navigator.geolocation.getCurrentPosition(({coords}) => setLocation(coords.latitude.toFixed(2) + ", " + coords.longitude.toFixed(2)), () => setManual(true), {timeout:8000});
  }
  return <form action="/find-mechanic" className="grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-card sm:grid-cols-[1fr_1fr_auto]">
    {manual ? <input name="location" autoFocus aria-label="Area or city" placeholder="Enter area or city" className="rounded-xl border border-line px-3"/> : <><input type="hidden" name="location" value={location}/><button type="button" onClick={locate} className="flex h-11 items-center gap-2 rounded-xl border border-line px-3 text-sm"><Crosshair size={16}/>{location || "Use my current location"}</button></>}
    <select name="service" aria-label="Service" className="h-11 rounded-xl border border-line px-3 text-sm"><option value="">What&apos;s the problem?</option>{categories.map(c => <option key={c.id}>{c.name}</option>)}</select>
    <Button type="submit"><Search size={16}/>Find a Mechanic</Button>
  </form>;
}

