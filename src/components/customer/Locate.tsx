"use client";
import { useState } from "react";
export function Locate({ area }: { area: string }) {
  const [value, set] = useState(area),
    [message, status] = useState("");
  function locate() {
    const fail = () => status("Location unavailable. Enter an area or city.");
    if (!navigator.geolocation) return fail();
    status("Locating…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        set(coords.latitude.toFixed(3) + "," + coords.longitude.toFixed(3));
        status("Location selected");
      },
      fail,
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
      >
        Use current location
      </button>
      <p role="status">{message}</p>
    </div>
  );
}
