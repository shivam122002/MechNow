"use client";
import { useState } from "react";
export function Locate({ area }: { area: string }) {
  const [value, set] = useState(area),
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
        try { const r=await fetch(`/api/geocoding?mode=reverse&lat=${coords.latitude}&lon=${coords.longitude}`); const data=await r.json(); if(!r.ok || !data.results?.[0]) throw new Error(); set(data.results[0].formattedAddress); status("Readable location selected"); }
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
    <div>
      <label>
        Area or city
        <input
          className="field"
          name="location"
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <button
        type="button"
        className="pt-3 font-semibold text-brand-700"
        onClick={locate}
        disabled={locating}
        aria-busy={locating}
      >
        Use current location
      </button>
      <p role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
