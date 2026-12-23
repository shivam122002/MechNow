"use client";
import { useRef, useState } from "react";
import { LocateFixed, MapPin, Search, X } from "lucide-react";
import { point } from "@/lib/distance";
import { ButtonLoader } from "@/components/ui/Loader";

type Place = {
  formattedAddress: string; lat: number; lon: number; placeId?: string;
  city?: string; locality?: string; state?: string; postalCode?: string;
};
type Selection = Place & { source: "manual" | "gps" };
export const unresolved = "We couldn't identify this location. Please select a location from the suggestions.";

export function Locate({ query = {}, hero = false }: { query?: Record<string,string>; hero?: boolean }) {
  const origin = point(query.location || "");
  const [selected, select] = useState<Selection | null>(origin ? {
    lat: origin.lat, lon: origin.lng, source: query.source === "manual" ? "manual" : "gps",
    formattedAddress: query.label || "Current location",
  } : null);
  const [value, set] = useState(selected?.formattedAddress || query.location || "");
  const [options, suggest] = useState<Place[]>([]);
  const [notice, status] = useState("");
  const [busy, pending] = useState(false);
  const revision = useRef(0);
  const input = useRef<HTMLInputElement>(null);

  function reset(text: string) {
    revision.current++;
    select(null);
    suggest([]);
    pending(false);
    set(text);
    status("");
    input.current?.setCustomValidity(text.includes(",") ? unresolved : "");
  }
  function choose(place: Selection) {
    reset(place.formattedAddress);
    input.current?.setCustomValidity("");
    select(place);
    status("Location selected.");
  }
  async function lookup() {
    const id = ++revision.current;
    input.current?.setCustomValidity("Please wait for the location lookup.");
    pending(true);
    suggest([]);
    status("Searching for addresses...");
    try {
      const response = await fetch("/api/geocoding?mode=search&q=" + encodeURIComponent(value.trim()));
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (revision.current !== id) return;
      const results: Place[] = data.results;
      suggest(results);
      status(results.length ? "Select a matching address." : unresolved);
    } catch {
      if (revision.current === id) status("Address search unavailable. Retry with Search addresses.");
    } finally {
      if (revision.current === id) {
        pending(false);
        input.current?.setCustomValidity(unresolved);
      }
    }
  }
  function locate() {
    const id = ++revision.current;
    function fail(message: string) {
      if (revision.current !== id) return;
      pending(false);
      input.current?.setCustomValidity(!selected && value.includes(",") ? unresolved : "");
      status(message);
    }
    if (!navigator.geolocation) return fail("Location unavailable. Search for an address.");
    input.current?.setCustomValidity("Please wait for the location lookup.");
    pending(true);
    suggest([]);
    status("Finding your location...");
    navigator.geolocation.getCurrentPosition(async ({coords}) => {
      if (revision.current !== id) return;
      const { latitude: lat, longitude: lon } = coords;
      try {
        const response = await fetch("/api/geocoding?mode=reverse&lat=" + lat + "&lon=" + lon);
        const address = (await response.json()).results?.[0];
        if (!response.ok || !address) throw new Error();
        if (revision.current === id) choose({...address, lat, lon, source:"gps"});
      } catch {
        if (revision.current !== id) return;
        choose({lat, lon, formattedAddress:"Current location", source:"gps"});
        status("GPS selected. Address unavailable. Retry or search manually.");
      }
    }, error => fail(error.code === 1 ? "Location permission denied. Enter an area or city."
      : error.code === 3 ? "Location lookup timed out. Try again." : "Location unavailable. Try again."),
    {timeout:8000});
  }
  const manual = selected?.source === "manual";
  const coords = selected && [selected.lat, selected.lon].map(n => manual ? String(n) : n.toFixed(3)).join(",");
  const searchable = !selected && value.trim().length >= 3 && value.trim().length <= 120;
  return <div className="min-w-0">
    <input type="hidden" name="location" value={coords || value.trim()} />
    {selected && <input type="hidden" name="source" value={selected.source} />}
    {manual && <input type="hidden" name="label" value={value} />}
    {!hero && <span className="mb-1 block font-medium">Area or city</span>}
    <div className="flex min-h-12 items-center rounded-xl border border-line bg-white pl-2 focus-within:ring-2 focus-within:ring-brand-600">
      {hero && <MapPin size={17} className="shrink-0 text-brand-600"/>}
      <input ref={input} className="h-11 min-w-0 flex-1 px-1" aria-label="Area or city"
        placeholder="Enter area or city" autoComplete="off" value={value} title={value}
        onChange={e => reset(e.target.value)}
        onKeyDown={e => {
          if (e.key === "Enter" && searchable && !busy) { e.preventDefault(); void lookup(); }
          if (e.key === "Escape") suggest([]);
        }}/>
      {value && <button type="button" aria-label="Clear location" className="grid size-10 place-items-center" onClick={() => {reset(""); input.current?.focus();}}><X size={16}/></button>}
      <button type="button" aria-label="Use current location" disabled={busy} onClick={locate}
        className="grid size-11 place-items-center text-brand-700"><LocateFixed size={18}/></button>
    </div>
    {searchable && <button type="button" disabled={busy} onClick={lookup} className="flex min-h-11 items-center gap-2 font-semibold text-brand-700"><Search size={16}/>Search addresses</button>}
    <p role="status" className="text-sm">{busy && <ButtonLoader/>}{notice}</p>
    {!!options.length && <ul className="max-h-64 overflow-auto rounded-xl border border-line bg-white text-sm">
      {options.map((place,i) => <li key={i}><button type="button" className="w-full border-b border-line p-3 text-left hover:bg-brand-50" onClick={() => choose({...place, source:"manual"})}>{place.formattedAddress}</button></li>)}
    </ul>}
  </div>;
}
