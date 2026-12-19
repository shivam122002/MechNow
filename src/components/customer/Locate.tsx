"use client";
import { ButtonLoader } from "@/components/ui/Loader";
import { point } from "@/lib/distance";
import { LocateFixed } from "lucide-react";
import { useState } from "react";
export function Locate({ area }: { area: string }) {
  const [value, set] = useState(point(area) ? "Current location" : area),
    [origin,setOrigin]=useState(point(area)?area:""),
    [message, status] = useState(""),
    [locating, setLocating] = useState(false);
  function locate() {
    const fail = (text: string) => {
      setLocating(false);
      status(text);
    };
    if (!navigator.geolocation)
      return fail("Location is not available in this browser.");
    setLocating(true);
    status("Locating…");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try { const r=await fetch(`/api/geocoding?mode=reverse&lat=${coords.latitude}&lon=${coords.longitude}`); const data=await r.json(); if(!r.ok || !data.results?.[0]) throw new Error(); setOrigin(coords.latitude.toFixed(3)+","+coords.longitude.toFixed(3)); set(data.results[0].formattedAddress); status("Readable location selected"); }
        catch { status("Address lookup failed. Enter an area or city manually."); }
        finally { setLocating(false); }
      },
      (error) =>
        fail(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied."
            : error.code === error.TIMEOUT
              ? "Location lookup timed out. Try again."
              : "Location is currently unavailable.",
        ),
      { timeout: 8000 },
    );
  }
  return (
    <div className="relative">
      <input type="hidden" name="location" value={origin||value}/>
      <label>
        Area or city
        <input
          className="field !pr-11" readOnly={locating}
          value={value}
          onChange={(e) => {setOrigin("");status("");set(e.target.value)}}
        />
      </label>
      <button
        type="button"
        aria-label="Use current location" title="Use current location" className="absolute right-0 top-6 grid size-11 place-items-center text-brand-700"
        onClick={locate}
        disabled={locating}
        aria-busy={locating}
      >
        {locating?<ButtonLoader/>:<LocateFixed size={18}/>}
      </button>
      <p role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
