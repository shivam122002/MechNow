"use client";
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
  function locate() {
    const fail = () =>
      setMessage("Location unavailable. Enter an area or city.");
    if (!navigator.geolocation) return fail();
    setMessage("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setValue(
          coords.latitude.toFixed(3) + "," + coords.longitude.toFixed(3),
        );
        setMessage(
          "Searching by coordinates requires mechanics with a saved GPS location.",
        );
      },
      fail,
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
          onClick={locate}
        >
          <LocateFixed size={20} />
        </button>
      </label>
      <select
        defaultValue={service}
        name="service"
        aria-label="Service"
        className="min-w-0 h-12 rounded-xl border border-line px-3 text-sm"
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
