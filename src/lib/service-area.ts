import { point } from "./distance";
import { z } from "zod";

type Data = Record<string, string | null | undefined>;

export function baseAddress(data: Data) {
  const detailIsAddress = data.type === "Workshop / Garage" || data.type === "Individual Mechanic";
  return data.address?.trim() || (detailIsAddress ? data.detail?.trim() : "") || "";
}

export function coverage(data: Data) {
  const radius = Number(data.radius);
  return [data.location?.trim(), Number.isInteger(radius) && radius >= 1 && radius <= 200 ? radius + " km" : ""]
    .filter(Boolean).join(" · ") || "Service area not set";
}

const area = z.object({
  address: z.string().trim().max(180, "Address must be at most 180 characters.")
    .regex(/[\p{L}\p{N}]/u, "Enter your workshop or base address."),
  location: z.string().trim().max(180, "Service locations must be at most 180 characters.")
    .refine(value => value.split(",").every(part => /[\p{L}\p{N}]/u.test(part)), "Enter a city or service area between each comma."),
  radius: z.string().trim().refine(value => /^\d{1,3}$/.test(value) && +value >= 1 && +value <= 200,
    "Enter a whole radius from 1 to 200 km."),
  point: z.string().trim().refine(value => !value || (value.length <= 60 && !!point(value)),
    "Enter valid latitude,longitude coordinates or leave the field blank."),
});

export function parseArea(data: Data, form: FormData) {
  const fields = ["address","location","radius","point"];
  if (fields.some(key => form.getAll(key).length > 1))
    return { error: "Submit one value per service-area field." } as const;
  const result = area.safeParse(Object.fromEntries(fields.map(key => [key, form.get(key) ?? ""])));
  if (!result.success) return { error: result.error.issues[0].message } as const;
  const values = result.data;
  const saved = data.point?.trim() || "";
  if (point(saved)) {
    if (!values.point) values.point = saved;
    if ((values.address !== baseAddress(data) || values.location !== data.location?.trim() || values.point !== saved)
      && form.get("confirmPoint") !== "yes")
      return { error: "Check the coordinates and confirm they match the updated base address." } as const;
  }
  return { values } as const;
}
