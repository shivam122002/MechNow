import { catalog } from "@/server/work";
import { customer } from "@/server/customer";
import { eligible } from "@/server/profile";
import { getDatabase } from "@/db";
import {
  profiles,
  vehicles,
  user,
  bookings,
  reviews,
  serviceCategories,
} from "@/db/schema";
import { categories } from "@/lib/catalog";
import { eq, and, inArray } from "drizzle-orm";
import { z } from "zod";
const field = z.string().trim().min(1).max(100);
const vehicle = z.object({
  type: z.enum(categories),
  make: field,
  model: field,
  registration: z
    .string()
    .toUpperCase()
    .transform((v) => v.replace(/\s/g, ""))
    .pipe(z.string().regex(/^[A-Z0-9-]{4,18}$/)),
});
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const ok = () => Response.json({ saved: true });
export async function POST(request: Request) {
  const me = await customer();
  if (!me || request.headers.get("origin") !== new URL(request.url).origin)
    return fail("Access denied", 403);
  const db = getDatabase(),
    owner = me.actor.id;
  const form = Object.fromEntries(await request.formData());
  const { action, id } = form;
  if (action === "profile") {
    const parsed = z
      .object({ address: field, location: field })
      .safeParse(form);
    if (!parsed.success) return fail("Enter your address and location.");
    await db
      .update(profiles)
      .set({ data: { ...me.profile.data, ...parsed.data } })
      .where(eq(profiles.id, owner));
    return ok();
  }
  if (action === "add") {
    const data = vehicle.safeParse(form);
    if (!data.success)
      return fail("Check all fields and use 4–18 characters for registration.");
    const rows = await db
      .insert(vehicles)
      .values({ ...data.data, owner })
      .onConflictDoNothing()
      .returning();
    return rows.length ? ok() : fail("Registration already recorded.", 409);
  }
  if (typeof id !== "string" || !z.uuid().safeParse(id))
    return fail("Invalid reference");
  const owned = and(eq(vehicles.id, id), eq(vehicles.owner, owner));
  if (action === "edit") {
    const data = vehicle.safeParse(form);
    if (!data.success) return fail("Check vehicle fields and registration.");
    try {
      const rows = await db
        .update(vehicles)
        .set(data.data)
        .where(owned)
        .returning();
      return rows.length ? ok() : fail("Vehicle unavailable", 404);
    } catch (e) {
      if ((e as { cause?: { code?: string } }).cause?.code === "23505")
        return fail("Registration already recorded.", 409);
      throw e;
    }
  }
  return db.transaction(async (tx) => {
    if (action === "approve") {
      if (
        typeof form.amount !== "string" ||
        !/^[1-9]\d{0,6}$/.test(form.amount)
      )
        return fail("Invalid estimate.");
      const [row] = await tx
        .update(bookings)
        .set({ status: "ESTIMATE_APPROVED" })
        .where(
          and(
            eq(bookings.id, id),
            eq(bookings.owner, owner),
            eq(bookings.status, "ESTIMATE_PENDING"),
            eq(bookings.estimate, Number(form.amount) || 0),
          ),
        )
        .returning({ id: bookings.id });
      return row ? ok() : fail("Estimate changed. Refresh to check.", 409);
    }
    if (action === "cancel") {
      const changed = await tx
        .update(bookings)
        .set({ status: "CANCELLED" })
        .where(
          and(
            eq(bookings.id, id),
            eq(bookings.owner, owner),
            eq(bookings.status, "REQUESTED"),
          ),
        )
        .returning({ id: bookings.id });
      return changed.length
        ? ok()
        : fail("Request unavailable for cancellation.", 409);
    }
    if (action === "review") {
      const data = z
        .object({
          rating: z.coerce.number().int().min(1).max(5),
          comment: field,
        })
        .safeParse(form);
      const [job] = await tx
        .select()
        .from(bookings)
        .where(
          and(
            eq(bookings.owner, owner),
            eq(bookings.id, id),
            eq(bookings.status, "PAYMENT_COMPLETED"),
          ),
        );
      if (!job || !data.success) return fail("Review unavailable", 403);
      const rows = await tx
        .insert(reviews)
        .values({ booking: id, submitted: new Date(), ...data.data })
        .onConflictDoNothing()
        .returning();
      return rows.length ? ok() : fail("Already reviewed", 409);
    }
    const [car] = await tx.select().from(vehicles).where(owned).for("update");
    if (!car) return fail("Vehicle unavailable", 404);
    const [open] = await tx
      .select()
      .from(bookings)
      .where(
        and(
          eq(bookings.vehicle, id),
          inArray(bookings.status, [
            "REQUESTED",
            "SEARCHING_MECHANIC",
            "MECHANIC_ASSIGNED",
            "ACCEPTED",
            "ON_THE_WAY",
            "ARRIVED",
            "ESTIMATE_PENDING",
            "ESTIMATE_APPROVED",
            "SERVICE_IN_PROGRESS",
            "DISPUTED",
          ]),
        ),
      );
    if (open) return fail("This vehicle already has an active booking.", 409);
    if (action === "remove") {
      await tx.delete(vehicles).where(owned);
      return ok();
    }
    const details = z
      .object({
        mechanic: field,
        service: field,
        problem: z.string().trim().min(3).max(500),
        address: field,
      })
      .safeParse(form);
    if (action !== "book" || !details.success)
      return fail("Check request details.");
    const [category] = await tx
      .select()
      .from(serviceCategories)
      .where(
        and(
          eq(serviceCategories.active, true),
          eq(serviceCategories.name, details.data.service),
        ),
      )
      .for("share");
    if (!category || !car.type || !category.types.includes(car.type))
      return fail("Choose an active service for this vehicle.");
    const [provider] = await tx
      .select({ data: profiles.data, offers: profiles.offers })
      .from(profiles)
      .innerJoin(user, eq(profiles.id, user.id))
      .where(and(eligible, eq(profiles.id, details.data.mechanic)))
      .for("share");
    if (
      !provider ||
      !car.type ||
      !catalog(provider).some(
        (o) => o.name === details.data.service && o.types.includes(car.type!),
      )
    )
      return fail("Select a compatible vehicle and service.");
    await tx.insert(bookings).values({
      ...details.data,
      owner,
      vehicle: id,
      registration: car.registration,
      vehicleLabel: [car.type, car.make, car.model].filter(Boolean).join(" "),
      business: provider.data.business,
    });
    return ok();
  });
}
