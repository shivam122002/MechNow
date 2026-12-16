import { and, eq, gt, sql } from "drizzle-orm";
import { getDatabase } from "@/db";
import { profiles, user, reviews, bookings } from "@/db/schema";
import { listings } from "./categories";
import { catalog } from "./work";
import { batches, batchSize } from "./queries";
import { within } from "@/lib/distance";

export const bookingPath = (id: string) => "/customer/find?" + new URLSearchParams({mechanic:id});

// Only approved profiles can be shared. Offline profiles remain viewable by link.
export async function publicMechanics(filter: {id?:string; area?:string; service?:string}) {
  const db = getDatabase();
  const available = await listings();
  const results = await batches(after => db.select({
    id: profiles.id, online: profiles.online,
    name: sql<string>`${profiles.data}->>'business'`,
    services: sql<string>`${profiles.data}->>'services'`,
    vehicles: sql<string>`${profiles.data}->>'vehicles'`,
    radius: sql<string>`${profiles.data}->>'radius'`,
    location: sql<string>`${profiles.data}->>'location'`,
    point: sql<string>`${profiles.data}->>'point'`,
    offers: profiles.offers,
  }).from(profiles).innerJoin(user,eq(user.id,profiles.id))
    .where(and(eq(user.role,"MECHANIC"),eq(profiles.state,"APPROVED"),
      filter.id !== undefined ? eq(profiles.id,filter.id) : eq(profiles.online,true),
      after ? gt(profiles.id,after) : undefined))
    .orderBy(profiles.id).limit(batchSize), row=>row.id);
  const feedback = await batches(after => db
    .select({ mechanic: bookings.mechanic, total: sql<number>`count(*)`.mapWith(Number),
      average: sql<number>`avg(${reviews.rating})`.mapWith(Number) })
    .from(reviews)
    .innerJoin(bookings, eq(bookings.id,reviews.booking))
    .where(and(eq(bookings.status,"PAYMENT_COMPLETED"),eq(reviews.moderation,"VISIBLE"),
      filter.id !== undefined ? eq(bookings.mechanic,filter.id) : undefined,
      after ? gt(bookings.mechanic,after) : undefined))
    .groupBy(bookings.mechanic).orderBy(bookings.mechanic).limit(batchSize), row=>row.mechanic);
  const scores = new Map(feedback.map(row=>[row.mechanic,row]));
  return results.flatMap(row=>{
    const radius = Number(row.radius);
    if (filter.area && !within(filter.area,row.location,row.point,radius)) return [];
    const offers = catalog({data:{services:row.services,vehicles:row.vehicles},offers:row.offers})
      .flatMap(offer=>{
        const category = available.find(item=>item.name===offer.name);
        const types = category?.types.filter(type=>offer.types.includes(type));
        if (!types?.length) return [];
        return [{name:offer.name,types,price:/^[1-9]\d{0,6}$/.test(offer.price) ? Number(offer.price) : null}];
      });
    if (!offers.length || (filter.service && !offers.some(o=>o.name===filter.service))) return [];
    const prices = offers.flatMap(o=>o.price ? [o.price] : []);
    const score = scores.get(row.id);
    // Free-text location and GPS are for server-side matching only.
    return [{
      id:row.id,name:row.name?.trim() || "Verified mechanic",online:row.online,
      radius:Number.isInteger(radius) && radius>=1 && radius<=200 ? radius : null,
      offers, startingPrice:prices.length ? Math.min(...prices) : null,
      average:score?.average, reviewCount:score?.total ?? 0,
    }];
  });
}
