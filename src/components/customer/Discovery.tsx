import { discover, type Query } from "@/server/customer";
import { services, categories } from "@/lib/catalog";
import { Button, LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Action } from "./Action";
import { Locate } from "./Locate";
import type { overview } from "@/server/customer";
import { BadgeCheck, MapPin } from "lucide-react";

export async function Discovery({
  q,
  garage,
  address,
}: {
  q: Query;
  garage: Awaited<ReturnType<typeof overview>>["garage"];
  address: string;
}) {
  const list = await discover(q);
  const select = (key: string, label: string, values: string[]) => (
    <label>
      {label}
      <select className="field" name={key} defaultValue={q[key] || ""}>
        <option value="">Any</option>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[18rem_1fr]">
      <Card className="p-5">
        <form className="grid gap-4 text-sm">
          <Locate key={q.location} area={q.location || ""} />
          {select("service", "Service", services)}
          {select("type", "Vehicle type", categories)}
          {select("range", "Maximum distance (km)", ["5", "10", "20", "50"])}
          {select("rating", "Minimum rating", ["3", "4", "4.5", "5"])}
          <Button type="submit">Search mechanics</Button>
          <LinkButton variant="ghost" href="/customer/find">
            Clear filters
          </LinkButton>
        </form>
      </Card>
      <section className="grid min-w-0 gap-4">
        {q.range && !q.location?.includes(",") && (
          <p role="status">Use your current location for distances.</p>
        )}
        {!list.length && (
          <Card className="p-8 text-center">
            <MapPin className="mx-auto mb-4 text-brand-600" />
            <h2 className="font-bold">No matching mechanics</h2>
            <p className="text-muted">
              Try another area or broaden your filters.
            </p>
          </Card>
        )}
        {list.map((m) => {
          const cars = garage.filter((v) => v.type && m.types.includes(v.type));
          return (
            <Card key={m.id} className="space-y-4 p-5">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                {m.name}
                <BadgeCheck aria-label="Verified" className="text-brand-600" />
              </h2>
              <p className="text-sm text-muted">
                {m.area} ·{" "}
                {m.km === null
                  ? "Distance unknown"
                  : m.km.toFixed(1) + " km away"}{" "}
                · Availability unconfirmed
              </p>
              <p>
                {m.average
                  ? m.average.toFixed(1) +
                    " / 5 · " +
                    m.ratings.length +
                    " reviews"
                  : "No ratings yet"}
              </p>
              <div className="flex flex-wrap gap-2">
                {m.skills.map((s) => (
                  <span
                    key={s}
                    className="rounded-lg bg-brand-50 px-3 py-1 text-sm text-brand-700"
                  >
                    {s}
                  </span>
                ))}
              </div>
              <details>
                <summary className="py-2 font-semibold text-brand-700">
                  View Profile
                </summary>
                <p>
                  {m.specialization} · {m.years} years of experience
                </p>
                <p>{m.types.join(", ")}</p>
                {m.ratings.map((r, i) => (
                  <blockquote key={i}>
                    {r.rating}/5 · {r.comment}
                  </blockquote>
                ))}
                {m.coords && (
                  <iframe
                    loading="lazy"
                    title={m.name + " saved service area"}
                    className="mt-3 h-60 w-full rounded-xl"
                    referrerPolicy="no-referrer"
                    src={
                      "https://www.openstreetmap.org/export/embed.html?bbox=" +
                      [
                        m.coords.lng - 0.04,
                        m.coords.lat - 0.04,
                        m.coords.lng + 0.04,
                        m.coords.lat + 0.04,
                      ].join(",") +
                      "&layer=mapnik&marker=" +
                      m.coords.lat +
                      "," +
                      m.coords.lng
                    }
                  />
                )}
              </details>
              <details>
                <summary className="rounded-xl bg-brand-600 px-4 py-3 text-center font-semibold text-white">
                  Book Now
                </summary>
                {!cars.length ? (
                  <LinkButton href="/customer/vehicles" variant="ghost">
                    Add a compatible vehicle
                  </LinkButton>
                ) : (
                  <Action action="book" label="Send request" to="bookings">
                    <p className="mt-4 text-sm">
                      Requests await mechanic confirmation. Dispatch is
                      currently unavailable.
                    </p>
                    <input type="hidden" name="mechanic" value={m.id} />
                    <label>
                      Vehicle
                      <select name="id" className="field">
                        {cars.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.registration}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Service
                      <select
                        name="service"
                        defaultValue={q.service}
                        className="field"
                      >
                        {m.skills.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Service address
                      <input
                        name="address"
                        className="field"
                        defaultValue={address}
                        required
                        maxLength={100}
                      />
                    </label>
                    <label>
                      Problem
                      <textarea
                        className="field"
                        name="problem"
                        minLength={3}
                        maxLength={500}
                        required
                      />
                    </label>
                  </Action>
                )}
              </details>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
