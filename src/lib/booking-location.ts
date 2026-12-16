import { z } from "zod";
import { point } from "./distance";
export type LocationDetails = {formattedAddress:string;locality?:string;city?:string;state?:string;postalCode?:string;landmark?:string};

export const serviceLocation = z.object({
  address: z.string().trim().min(1).max(240).regex(/[\p{L}\p{N}]/u),
  servicePoint: z.string().max(60).refine(value => !!point(value)).optional(),
  confirmPin: z.literal("yes").optional(),
  timing: z.enum(["now","scheduled"]).default("now"),
  scheduledAt: z.iso.datetime({local:true,precision:-1}).optional(),
  locationData: z.string().optional(),
}).transform((value, ctx) => {
  if (value.servicePoint && !value.confirmPin) {
    ctx.addIssue({code:"custom",message:"Confirm the service pin and address."});
    return z.NEVER;
  }
  const scheduledAt = value.scheduledAt ? new Date(value.scheduledAt + ":00+05:30") : null;
  if ((value.timing === "scheduled") !== !!scheduledAt ||
      (scheduledAt && !(scheduledAt.getTime() > Date.now()))) {
    ctx.addIssue({code:"custom",message:"Select a future service time in IST."});
    return z.NEVER;
  }
  let locationData: LocationDetails | null = null;
  if (value.locationData) {
    try { const parsed=JSON.parse(value.locationData) as Record<string,unknown>; if (typeof parsed.formattedAddress !== "string") throw new Error(); locationData={formattedAddress:parsed.formattedAddress,...Object.fromEntries(Object.entries(parsed).filter(([k,v])=>["locality","city","state","postalCode","landmark"].includes(k)&&typeof v === "string"))} as LocationDetails; }
    catch { ctx.addIssue({code:"custom",message:"Choose a valid formatted service address."}); return z.NEVER; }
  }
  return {address:value.address, servicePoint:value.servicePoint ?? null, scheduledAt, locationData};
});

export function serviceTime(at: Date | null) {
  return at ? at.toLocaleString("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"}) + " IST" : "Immediate request";
}
