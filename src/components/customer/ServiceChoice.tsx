"use client";
import { useState } from "react";
export function ServiceChoice({
  cars,
  options,
}: {
  cars: { id: string; registration: string; type: string | null }[];
  options: { name: string; types: string[] }[];
}) {
  const [id, setId] = useState(cars[0].id);
  const type = cars.find((c) => c.id === id)?.type;
  return (
    <>
      <label>
        Vehicle
        <select
          name="id"
          className="field"
          value={id}
          onChange={(e) => setId(e.target.value)}
        >
          {cars.map((c) => (
            <option key={c.id} value={c.id}>
              {c.registration}
            </option>
          ))}
        </select>
      </label>
      <label>
        Service
        <select name="service" className="field" key={id} required>
          {options
            .filter((o) => type && o.types.includes(type))
            .map((o) => (
              <option key={o.name}>{o.name}</option>
            ))}
        </select>
      </label>
    </>
  );
}
