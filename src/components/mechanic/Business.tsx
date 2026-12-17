import { Card } from "@/components/ui/card";
import { Action } from "@/components/customer/Action";
import { Coordinates } from "@/components/Coordinates";
import { point } from "@/lib/distance";
import { baseAddress, coverage } from "@/lib/service-area";
import { categories } from "@/lib/catalog";
import type { Offer, profiles } from "@/db/schema";
type Profile = typeof profiles.$inferSelect;
import { names } from "@/server/categories";
export async function Business({
  p,
  offers,
  section,
}: {
  p: Profile;
  offers: Offer[];
  section: string;
}) {
  const services = await names();
  const d = p.data,
    coords = point(d.point || "");
  const revision = <input type="hidden" name="revision" value={p.revision} />;
  const editor = (o?: Offer) => (
    <Action
      mechanic
      action="service"
      to="services"
      label={o ? "Save service" : "Add service"}
    >
      {revision}
      <input type="hidden" name="original" value={o?.name || ""} />
      <label>
        Service
        <select
          className="field"
          name="name"
          required
          defaultValue={o?.name || ""}
        >
          <option value="">Choose service</option>
          {services.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label>
        Description
        <textarea
          className="field"
          name="description"
          maxLength={400}
          defaultValue={o?.description}
        />
      </label>
      <label>
        Starting price (₹, optional)
        <input
          type="number"
          min="1"
          max="9999999"
          className="field"
          name="price"
          defaultValue={o?.price}
        />
      </label>
      <label>
        Vehicles · select one or more
        <select
          name="types"
          multiple
          required
          className="field"
          defaultValue={o?.types || []}
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
    </Action>
  );
  if (section === "services")
    return (
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          {!offers.length && (
            <Card className="p-6">Add your first service to go online.</Card>
          )}
          {offers.map((o) => (
            <Card key={o.name} className="space-y-3 p-5">
              <h2 className="font-bold">
                {o.name} {o.price && " · from ₹" + o.price}
              </h2>
              <p className="text-sm text-muted">{o.types.join(" · ")}</p>
              <p>{o.description}</p>
              <details>
                <summary className="py-3 font-medium text-brand-700">
                  Edit service
                </summary>
                {editor(o)}
                <div className="mt-3">
                  <Action
                    mechanic
                    action="delete"
                    to="services"
                    label="Remove service"
                  >
                    {revision}
                    <input type="hidden" name="original" value={o.name} />
                  </Action>
                </div>
              </details>
            </Card>
          ))}
        </div>
        <Card className="p-5">
          <h2 className="mb-4 font-bold">New service</h2>
          {editor()}
        </Card>
      </div>
    );
  return (
    <div className="grid items-start gap-5 md:grid-cols-2">
      <Card className="p-5">
        <Action mechanic action="area" to="area" label="Save service area">
          {revision}
          <label>
            Workshop or base address
            <input
              name="address"
              required
              maxLength={180}
              defaultValue={baseAddress(d)}
              className="field"
            />
          </label>
          <label>
            Service locations (comma separated)
            <input
              name="location"
              defaultValue={d.location ?? ""}
              required
              maxLength={180}
              className="field"
            />
          </label>
          <label>
            Coverage radius (km)
            <input
              name="radius"
              defaultValue={d.radius ?? ""}
              required
              min="1"
              max="200"
              type="number"
              className="field"
            />
          </label>
          <label>
            Doorstep service
            <select
              className="field"
              name="doorstep"
              defaultValue={d.doorstep || "No"}
            >
              <option>No</option>
              <option>Yes</option>
            </select>
          </label>
          <div>
            Workshop coordinates
            <Coordinates initial={d.point} />
          </div>
        </Action>
      </Card>
      <Card className="order-first space-y-3 p-5 md:sticky md:top-20 md:order-last">
        <h2 className="font-bold">Saved location</h2>
        <p>{coverage(d)}</p>
        <p>{d.address?.trim() || (baseAddress(d) ? "Review the base from onboarding and save to confirm." : "Base address not provided.")}</p>
        {coords ? (
          <iframe
            title="Workshop location"
            className="h-56 w-full rounded-xl md:h-72"
            referrerPolicy="no-referrer"
            src={
              (process.env.NEXT_PUBLIC_OSM_EMBED_URL ?? "https://www.openstreetmap.org/export/embed.html") + "?bbox=" +
              [
                coords.lng - 0.04,
                coords.lat - 0.04,
                coords.lng + 0.04,
                coords.lat + 0.04,
              ].join(",") +
              "&layer=mapnik&marker=" +
              d.point
            }
          />
        ) : (
          <p>Save coordinates to show your workshop on the map.</p>
        )}
      </Card>
    </div>
  );
}
