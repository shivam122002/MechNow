import { z } from "zod";
export const trackingPoint=z.object({
  latitude:z.coerce.number().min(-90).max(90), longitude:z.coerce.number().min(-180).max(180),
  accuracy:z.coerce.number().finite().min(0).max(10000).optional(),
  heading:z.coerce.number().finite().min(0).max(360).optional(), speed:z.coerce.number().finite().min(0).max(1000).optional(),
});
export const trackingStatuses=["ACCEPTED","ON_THE_WAY","ARRIVED","ESTIMATE_PENDING","ESTIMATE_APPROVED","SERVICE_IN_PROGRESS"] as const;
