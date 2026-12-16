"use client";
import { useState } from "react";
import { types, businessFields } from "@/lib/catalog";
export function Business({ data }: { data: Record<string, string> }) {
  const [type, setType] = useState(data.type || types[0]);
  return (
    <>
      <label>
        Business type
        <select
          className="field"
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label>
        {businessFields[types.indexOf(type)]}
        <input
          className="field"
          name="business"
          defaultValue={data.business}
          required
        />
      </label>
      <label key={type}>
        {
          ["Home service base", "Garage address", "Service vehicle"][
            types.indexOf(type)
          ]
        }
        <input
          className="field"
          name="detail"
          defaultValue={type === data.type ? data.detail : ""}
          required
        />
      </label>
    </>
  );
}
