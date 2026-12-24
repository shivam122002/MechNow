import { isExternalId } from "@/lib/external-listing";
import { point } from "@/lib/distance";
import { z } from "zod";
import { categories } from "@/lib/catalog";

export function pageNumber(value: unknown) {
  return typeof value === "string" && /^[1-9]\d{0,4}$/.test(value) ? Number(value) : 1;
}

export const searchFilters = z.object({
  mechanic: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/).refine(id => !isExternalId(id)).optional(),
  searchId: z.string().uuid().or(z.literal("")).optional(),
  label: z.string().trim().min(1).max(512).optional(),
  source: z.enum(["manual","gps"]).optional(),
  location: z.string().trim().max(180).optional(),
  service: z.string().trim().max(80).optional(),
  type: z.enum(["", ...categories]).optional(),
  rating: z.enum(["", "3", "4", "4.5", "5"]).optional(),
  range: z.enum(["", "5", "10", "20", "50"]).optional(),
}).superRefine((q, ctx) => {
  const area = q.location || "";
  if (!point(area) && (q.source || q.label || area.includes(",") || /^[-+]?\d+(?:\.\d+)?$/.test(area))) {
    ctx.addIssue({ code:"custom", path:["location"], message:"Select a valid location from the suggestions." });
  }
});

// Existing portal totals require complete collections. Use stable keyset
// batches so a single database response never contains the entire backlog.
export const batchSize = 200;
export async function batches<T>(
  fetchPage: (after?: string) => PromiseLike<T[]>,
  key: (row: T) => string,
) {
  const rows: T[] = [];
  let after: string | undefined;
  for (;;) {
    const page = await fetchPage(after);
    rows.push(...page);
    if (page.length < batchSize) return rows;
    const last = key(page[page.length - 1]);
    if (last === after) throw new Error("Query cursor did not advance");
    after = last;
  }
}
