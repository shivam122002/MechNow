"use client";
import { useState } from "react";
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
      <p role="status">
        {message || (point ? "GPS location selected" : "Optional")}
      </p>
    </div>
  );
}
