"use client";
import { useState } from "react";
import { point as validPoint } from "@/lib/distance";
export function Coordinates({ initial }: { initial?: string }) {
  const [point, setPoint] = useState(initial || "");
  const [message, setMessage] = useState("");
  function locate() {
    const fail = () =>
      setMessage("GPS unavailable. You can still use your city.");
    if (!navigator.geolocation) return fail();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPoint(coords.latitude + "," + coords.longitude);
        setMessage("Location selected for distance matching.");
      },
      fail,
      { timeout: 8000 },
    );
  }
  return (
    <div>
      <input
        className="field mb-2"
        aria-label="Latitude,longitude"
        placeholder="Latitude,longitude"
        name="point"
        value={point}
        onChange={(e) => setPoint(e.target.value)}
      />
      <button className="text-brand-700" type="button" onClick={locate}>
        Use current location for distance matching
      </button>
      {initial && validPoint(initial) && (
        <label className="my-2 flex items-center gap-2">
          <input type="checkbox" name="confirmPoint" value="yes" />
          I confirm the coordinates match my base after changing the address, area or GPS.
        </label>
      )}
      <p role="status">
        {message || (point ? validPoint(point) ? "GPS location selected" : "Check coordinates" : initial && validPoint(initial) ? "Saved coordinates will be kept." : "Optional")}
      </p>
    </div>
  );
}
