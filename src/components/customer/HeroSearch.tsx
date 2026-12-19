"use client";
import { ButtonLoader } from "@/components/ui/Loader";
import { useState } from "react";
import { MapPin, Search, LocateFixed } from "lucide-react";

import { Button } from "@/components/ui/button";

export function HeroSearch({
  categories,
  area = "",
  service = "",
}: {
  area?: string;
  service?: string;
  categories: { id: string; name: string }[];
}) {
  const [value, setValue] = useState(area);
  const [message, setMessage] = useState("");
  const [locating, setLocating] = useState(false);
  function locate() {
    const fail = (text: string) => {
      setLocating(false);
      setMessage(text);
    };
    if (!navigator.geolocation)
      return fail("Location is not available in this browser.");
    setLocating(true);
    setMessage("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try { const r=await fetch(`/api/geocoding?mode=reverse&lat=${coords.latitude}&lon=${coords.longitude}`); const data=await r.json(); if(!r.ok || !data.results?.[0]) throw new Error(); setValue(data.results[0].formattedAddress); setMessage("Readable location selected."); }
        catch { setMessage("Address lookup failed. Enter an area or city manually."); }
        finally { setLocating(false); }
      },
      (error) =>
        fail(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied. Enter an area or city."
            : error.code === error.TIMEOUT
              ? "Location lookup timed out. Try again or enter an area."
              : "Location is currently unavailable. Enter an area or city.",
        ),
      { timeout: 8000 },
    );
  }
  return (
    <form
      action="/find-mechanic"
      className="grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-card sm:grid-cols-[1fr_1fr_auto]"
    >
      <label className="flex min-w-0 items-center gap-2 rounded-xl border border-line px-3">
        <MapPin className="text-brand-600" size={18} />
        <input
          className="h-12 min-w-0 w-full"
          aria-label="Area or city"
          name="location"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setMessage("");
          }}
          placeholder="Enter area or city"
        />
        <button
          type="button"
          aria-label="Use current location"
          aria-busy={locating}
          disabled={locating}
          onClick={locate}
        >
          {locating?<ButtonLoader/>:<LocateFixed size={20}/>}
        </button>
      </label>
      <select
        defaultValue={service}
        name="service"
        aria-label="Service"
        className="field min-w-0 h-12"
      >
        <option value="">What&apos;s the problem?</option>
        {categories.map((c) => (
          <option key={c.id}>{c.name}</option>
        ))}
      </select>
      <Button type="submit">
        <Search size={16} />
        Find a Mechanic
      </Button>
      {message && (
        <p className="sm:col-span-3" role="status">
          {message}
        </p>
      )}
    </form>
  );
}
