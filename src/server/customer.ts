import { listings } from "./categories";
import { catalog } from "./work";
import { rejectionNotes } from "./booking";
import { and, eq, gt, sql } from "drizzle-orm";
import { batches, batchSize, searchFilters } from "./queries";
import { getDatabase } from "@/db";
import { profiles, vehicles, bookings, user, reviews, audit, payments } from "@/db/schema";
import { z } from "zod";
import { current, eligible } from "./profile";
import { distance, point } from "@/lib/distance";

export async function customer(actor: Awaited<ReturnType<typeof current>>) {
  if (actor?.role !== "CUSTOMER") return null;
  const [profile] = await getDatabase()
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, actor.id), eq(profiles.state, "COMPLETE")));
  return profile ? { actor, profile } : null;
}
export async function bookingDetail(owner: string, id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const db = getDatabase();
  const owned = and(eq(bookings.id,id),eq(bookings.owner,owner));
  const [item] = await db.select({job:bookings, review:reviews, notes:rejectionNotes, payment:payments})
    .from(bookings).leftJoin(reviews,eq(reviews.booking,bookings.id)).leftJoin(payments,eq(payments.booking,bookings.id)).where(owned).limit(1);
  if (!item) return null;
  const events = await db.select({
    action:audit.action, at:sql<Date>`max(${audit.created})`.mapWith(audit.created),
  }).from(audit).innerJoin(bookings,sql`${audit.target} = ${bookings.id}::text`)
    .where(and(owned,eq(audit.entity,"bookings"))).groupBy(audit.action).limit(32);
  return {...item, events};
}

export async function overview(owner: string) {
  const db = getDatabase();
  const [garage, jobs] = await Promise.all([
    batches(after => db.select().from(vehicles).where(and(eq(vehicles.owner, owner), after ? gt(vehicles.id,after) : undefined))
      .orderBy(vehicles.id).limit(batchSize), car => car.id),
    batches(after => db
      .select({ job: bookings, review: reviews, notes: rejectionNotes })
      .from(bookings)
      .leftJoin(reviews, eq(reviews.booking, bookings.id))
      .where(and(eq(bookings.owner, owner), after ? gt(bookings.id,after) : undefined))
      .orderBy(bookings.id).limit(batchSize), row => row.job.id),
  ]);
  jobs.sort((a,b) => b.job.created.getTime() - a.job.created.getTime());
  const history = jobs.filter(({ job }) =>
    ["COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"].includes(job.status),
  );
  const cancelled = jobs.filter(({job}) => ["CANCELLED","REJECTED","EXPIRED"].includes(job.status));
  const closed = new Set([...history,...cancelled]);
  const active = jobs.filter(item => !closed.has(item));
  const pending = jobs.filter(
    ({ job, review }) =>
      ["ESTIMATE_PENDING", "PAYMENT_PENDING"].includes(job.status) ||
      (job.status === "PAYMENT_COMPLETED" && !review),
  );
  return { garage, jobs, history, active, cancelled, pending };
}
export type Query = Record<string, string>;
export async function discover(query: Query) {
  const parsed = searchFilters.safeParse(query);
  if (!parsed.success) throw parsed.error;
  const q = parsed.data;
  const db = getDatabase();
  const available = await listings();
  const providers = await batches(after => db
    .select({ id: profiles.id, data: profiles.data, offers: profiles.offers })
    .from(profiles)
    .innerJoin(user, eq(user.id, profiles.id))
    .where(and(eligible, q.mechanic ? eq(profiles.id,q.mechanic) : undefined, after ? gt(profiles.id,after) : undefined))
    .orderBy(profiles.id).limit(batchSize), row => row.id);
  const ranked = db.select({
    id: bookings.mechanic, rating: reviews.rating, comment: reviews.comment,
    rank: sql<number>`row_number() over (partition by ${bookings.mechanic} order by ${reviews.submitted} desc, ${reviews.booking})`.as("rank"),
  }).from(reviews)
    .innerJoin(bookings, eq(bookings.id, reviews.booking))
    .innerJoin(profiles, eq(profiles.id, bookings.mechanic))
    .innerJoin(user, eq(user.id, profiles.id))
    .where(and(eligible, q.mechanic ? eq(profiles.id,q.mechanic) : undefined, eq(bookings.status,"PAYMENT_COMPLETED"), eq(reviews.moderation,"VISIBLE")))
    .as("ranked");
  const feedback = await batches(after => db.select({
    id: ranked.id,
    average: sql<number>`avg(${ranked.rating})`.mapWith(Number),
    total: sql<number>`count(*)`.mapWith(Number),
    ratings: sql<{rating:number;comment:string}[]>`jsonb_agg(jsonb_build_object('rating', ${ranked.rating}, 'comment', ${ranked.comment}) order by ${ranked.rank}) filter (where ${ranked.rank} <= 10)`,
  }).from(ranked).where(after ? gt(ranked.id,after) : undefined)
    .groupBy(ranked.id).orderBy(ranked.id).limit(batchSize), row => row.id);
  const byMechanic = new Map(feedback.map(row => [row.id, row]));
  const area = String(q.location || "").trim(),
    origin = point(area);
  const results = providers
    .flatMap(({ id, data, offers }) => {
      const options = catalog({ data, offers })
        .map((o) => ({
          ...o,
          types: o.types.filter((t) =>
            available.some((a) => a.name === o.name && a.types.includes(t)),
          ),
        }))
        .filter((o) => o.types.length)
        .filter(
          (o) =>
            (!q.type || o.types.includes(q.type)) &&
            (!q.service || o.name === q.service),
        );
      if (!options.length) return [];
      const coords = point(data.point || "");
      const km = origin && coords ? distance(origin, coords) : null;
      const summary = byMechanic.get(id);
      const ratings = summary?.ratings ?? [];
      const average = summary?.average ?? null;
      const skills = options.map((o) => o.name),
        types = (data.vehicles || "").split(", ").filter(Boolean);
      if (
        origin
          ? km === null || !Number.isInteger(+data.radius) || +data.radius < 1 || +data.radius > 200 || km > +data.radius
          : !(data.location || "").toLowerCase().includes(area.toLowerCase())
      )
        return [];
      if (
        (q.service && !skills.includes(q.service)) ||
        (q.type && !types.includes(q.type)) ||
        (q.rating && (!average || average < Number(q.rating))) ||
        (q.range && (km === null || km > Number(q.range)))
      )
        return [];
      return [
        {
          id,
          skills,
          options,
          bio: data.bio,
          doorstep: data.doorstep,
          types,
          radius: Number(data.radius) || null,
          coords,
          km,
          ratings,
          reviewCount: summary?.total ?? 0,
          average,
          name: data.business,
          area: data.location || "",
          years: data.years,
          specialization: data.specialization,
        },
      ];
    })
    .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
  if (process.env.NODE_ENV === "development" && process.env.DEBUG_DISCOVERY === "true") {
    console.info("discovery", {
      source: q.source || (origin ? "coordinates" : area ? "area" : "all"),
      approximate: origin && [origin.lat.toFixed(1), origin.lng.toFixed(1)],
      rangeKm: q.range, vehicle: q.type, rating: q.rating, serviceFilter: !!q.service,
      eligible: providers.length, matched: results.length
    });
  }
  return results;
}
