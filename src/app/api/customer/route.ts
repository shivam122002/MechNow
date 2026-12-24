import { isExternalId } from "@/lib/external-listing";
import { api } from "@/server/errors";
import { after } from "next/server";
import { warmTranslation } from "@/server/translations";
import { enabled } from "@/server/translation-provider";
import { catalog } from "@/server/work";
import { serviceLocation } from "@/lib/booking-location";
import { point, within } from "@/lib/distance";
import { readForm } from "@/server/operation";
import { changeBooking } from "@/server/booking";
import { customer } from "@/server/customer";
import { current, eligible } from "@/server/profile";
import { getDatabase } from "@/db";
import {
  audit,
  profiles,
  vehicles,
  user,
  bookings,
  reviews,
  serviceCategories,
} from "@/db/schema";
import { categories } from "@/lib/catalog";
import { eq, and, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { createNotification } from "@/server/notifications";
const field = z.string().trim().min(1).max(100);
const vehicle = z.object({
  type: z.enum(categories),
  make: field,
  model: field,
  registration: z
    .string()
    .toUpperCase()
    .transform((v) => v.replace(/\s/g, ""))
    .pipe(z.string().regex(/^(?=.*[A-Z0-9])[A-Z0-9-]{4,18}$/)),
});
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const ok = () => Response.json({ saved: true });
function handlePOST(request: Request) {
  return submit(request);
}
async function submit(request: Request) {
  const actor = await current();
  if (!actor) return fail("Login required", 401);
  const me = await customer(actor);
  if (!me || request.headers.get("origin") !== new URL(request.url).origin)
    return fail("Access denied", 403);
  const db = getDatabase(),
    owner = me.actor.id;
  const body = await readForm(request);
  if (!body) return fail("Invalid form.");
  const form = Object.fromEntries(body);
  const { action, id } = form;
  if (!["profile","add","edit","remove","book","approve","rejectEstimate","cancel","review"].includes(String(action)))
    return fail("Unknown customer action.");
  if (action === "profile") {
    const parsed = z
      .object({ address: field, location: field })
      .safeParse(form);
    if (!parsed.success) return fail("Enter your address and location.");
    await db
      .update(profiles)
      .set({ data: sql`${profiles.data} || ${JSON.stringify(parsed.data)}::jsonb` })
      .where(eq(profiles.id, owner));
    return ok();
  }
  if (action === "add") {
    const data = vehicle.safeParse(form);
    if (!data.success) throw data.error;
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
    if (!data.success) throw data.error;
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
    if (action === "approve" || action === "cancel" || action === "rejectEstimate")
      return changeBooking(tx, { role: "CUSTOMER", id: owner }, form);
    if (action === "review") {
      const [ownedBooking] = await tx.select({ id: bookings.id }).from(bookings)
        .where(and(eq(bookings.owner, owner), eq(bookings.id, id)));
      if (!ownedBooking) return fail("Booking unavailable", 404);
      const data = z
        .object({
          rating: z.string().regex(/^[1-5]$/).transform(Number),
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
      if (!job) return fail("Review unavailable", 403);
      if (!data.success) return fail("Enter a rating from 1 to 5 and a comment.");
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
      .select({id: bookings.id})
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
      ).limit(1);
    if (open) return fail("This vehicle already has an active booking.", 409);
    if (action === "remove") {
      await tx.delete(vehicles).where(owned);
      return ok();
    }
    const details = z
      .object({
        mechanic: field.refine(id => !isExternalId(id)),
        service: field,
        problem: z.string().trim().min(3).max(500),
      })
      .safeParse(form);
    if (action !== "book" || !details.success)
      return fail("Check request details.");
    const location = serviceLocation.safeParse(form);
    if (!location.success) {
      const issue = location.error.issues[0];
      return fail(issue.code === "custom" ? issue.message : "Check your address, map pin and service time.");
    }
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
    const { servicePoint, scheduledAt } = location.data;
    if (servicePoint && point(provider.data.point || "") &&
        !within(servicePoint, "", provider.data.point, Number(provider.data.radius)))
      return fail("The pin is outside this mechanic’s service area. Choose another mechanic or location.");
    if (scheduledAt && scheduledAt.getTime() <= Date.now()) return fail("Select a future service time in IST.");
    const [created] = await tx.insert(bookings).values({
      ...details.data,
      ...location.data,
      problemLanguage:me.profile.preferredLanguage,
      owner,
      vehicle: id,
      registration: car.registration,
      vehicleLabel: [car.type, car.make, car.model].filter(Boolean).join(" "),
      business: provider.data.business,
    }).returning({ id: bookings.id });
    await tx.insert(audit).values({
      actor: owner, entity: "bookings", target: created.id, action: "REQUESTED", note: details.data.service,
    });
    await createNotification(tx, {
      userId: details.data.mechanic, type: "BOOKING_REQUESTED", relatedBookingId: created.id,
      title: "New booking request", message: "A customer has requested your mechanic service.",
      data: {bookingId: created.id},
    });
    if(enabled()) after(()=>warmTranslation({booking:created.id},actor));
    return Response.json({saved:true,id:created.id});
  });
}

export const POST = api("customer","POST",handlePOST);
