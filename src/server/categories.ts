import { getDatabase } from "@/db";
import { serviceCategories } from "@/db/schema";
import { eq } from "drizzle-orm";
import { services } from "@/lib/catalog";
export async function listings() {
  const rows = await getDatabase()
    .select()
    .from(serviceCategories)
    .where(eq(serviceCategories.active, true))
    .orderBy(serviceCategories.name);
  const order = (s: string) =>
    services.includes(s) ? services.indexOf(s) : 100;
  return rows.sort((a, b) => order(a.name) - order(b.name));
}
export async function names() {
  return (await listings()).map((r) => r.name);
}
