import { listings } from "./categories";
import { catalog } from "./work";
import { and, eq, desc } from "drizzle-orm";
import { getDatabase } from "@/db";
import { profiles, vehicles, bookings, user, reviews } from "@/db/schema";
import { current, eligible } from "./profile";
import { distance, point } from "@/lib/distance";

export async function customer() {
  const actor = await current();
  if (actor?.role !== "CUSTOMER") return null;
  const [profile] = await getDatabase()
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, actor.id), eq(profiles.state, "COMPLETE")));
  return profile ? { actor, profile } : null;
}
export async function overview(owner: string) {
  const db = getDatabase();
  const [garage, jobs] = await Promise.all([
    db.select().from(vehicles).where(eq(vehicles.owner, owner)),
    db
      .select({ job: bookings, review: reviews })
      .from(bookings)
      .leftJoin(reviews, eq(reviews.booking, bookings.id))
      .where(eq(bookings.owner, owner))
      .orderBy(desc(bookings.created)),
  ]);
  const history = jobs.filter(({ job }) =>
    ["COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"].includes(job.status),
  );
  const active = jobs.filter(
    ({ job }) =>
      ![
        "CANCELLED",
        "REJECTED",
        "EXPIRED",
        "COMPLETED",
        "PAYMENT_PENDING",
        "PAYMENT_COMPLETED",
      ].includes(job.status),
  );
  const pending = jobs.filter(
    ({ job, review }) =>
      ["ESTIMATE_PENDING", "PAYMENT_PENDING"].includes(job.status) ||
      (job.status === "PAYMENT_COMPLETED" && !review),
  );
  return { garage, jobs, history, active, pending };
}
export type Query = Record<string, string>;
export async function discover(q: Query) {
  const db = getDatabase();
  const available = await listings();
  const providers = await db
    .select({ id: profiles.id, data: profiles.data, offers: profiles.offers })
    .from(profiles)
    .innerJoin(user, eq(user.id, profiles.id))
    .where(eligible);
  const feedback = await db
    .select({
      id: bookings.mechanic,
      rating: reviews.rating,
      comment: reviews.comment,
    })
    .from(reviews)
    .innerJoin(bookings, eq(bookings.id, reviews.booking))
    .where(
      and(
        eq(bookings.status, "PAYMENT_COMPLETED"),
        eq(reviews.moderation, "VISIBLE"),
      ),
    );
  const area = String(q.location || "").trim(),
    origin = point(area);
  return providers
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
      const ratings = feedback.filter((r) => r.id === id);
      const average = ratings.length
        ? ratings.reduce((n, r) => n + r.rating, 0) / ratings.length
        : null;
      const skills = options.map((o) => o.name),
        types = data.vehicles.split(", ");
      if (
        origin
          ? km === null || km > Number(data.radius)
          : !data.location.toLowerCase().includes(area.toLowerCase())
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
          coords,
          km,
          ratings,
          average,
          name: data.business,
          area: data.location,
          years: data.years,
          specialization: data.specialization,
        },
      ];
    })
    .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
}
