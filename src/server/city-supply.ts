import { and, eq, inArray, notLike, sql } from "drizzle-orm";
import { getDatabase } from "@/db";
import { profiles, serviceCategories, user } from "@/db/schema";
import { eligible } from "./profile";

// Match catalog()'s explicit offers and legacy comma-separated profile fields.
// Only city/category pairs leave PostgreSQL. No reviews, GPS or user details.
export async function citySupply(slugs: string[]) {
  const city = sql<string>`lower(btrim(${profiles.data}->>'location'))`;
  const category = serviceCategories.name;
  const types = serviceCategories.types;
  return getDatabase().selectDistinct({ slug: city, service: category })
    .from(profiles)
    .innerJoin(user, eq(profiles.id, user.id))
    .innerJoin(serviceCategories, and(eq(serviceCategories.active, true), sql`
      case when ${profiles.offers} is null then
        ${category} = any(string_to_array(${profiles.data}->>'services', ', '))
        and ${types} && string_to_array(${profiles.data}->>'vehicles', ', ')
      when jsonb_typeof(${profiles.offers}) = 'array' then exists (
        select 1 from jsonb_array_elements(${profiles.offers}) as offer
        where offer->>'name' = ${category} and (offer->'types') ?| ${types}
      ) else false end`))
    .where(and(eligible, notLike(profiles.id, "mnqa%"), inArray(city, slugs)));
}
