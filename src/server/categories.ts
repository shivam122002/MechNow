import { cache } from "react";
import { getDatabase } from "@/db";
import { serviceCategories } from "@/db/schema";
import { and, eq, gt } from "drizzle-orm";
import { batches, batchSize } from "./queries";
import { services } from "@/lib/catalog";
export const listings = cache(async function listings() {
  const rows = await batches(after => getDatabase()
    .select()
    .from(serviceCategories)
    .where(and(eq(serviceCategories.active, true), after ? gt(serviceCategories.name, after) : undefined))
    .orderBy(serviceCategories.name).limit(batchSize), row => row.name);
  const order = (s: string) =>
    services.includes(s) ? services.indexOf(s) : 100;
  return rows.sort((a, b) => order(a.name) - order(b.name));
});
export async function names() {
  return (await listings()).map((r) => r.name);
}
