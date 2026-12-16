import { and, eq, desc } from "drizzle-orm";
import { bookings, profiles, user, reviews, type Offer } from "@/db/schema";
import { getDatabase } from "@/db";
import { listings } from "./categories";
import { categories } from "@/lib/catalog";
import { point } from "@/lib/distance";
import { z } from "zod";

type Profile = typeof profiles.$inferSelect;
export function catalog(p: Pick<Profile, "offers" | "data">): Offer[] {
  return (
    p.offers ??
    (p.data.services || "")
      .split(", ")
      .filter(Boolean)
      .map((name) => ({
        name,
        price: "",
        description: "",
        types: (p.data.vehicles || "").split(", "),
      }))
  );
}
type Status = typeof bookings.$inferSelect.status;
export const steps: Partial<Record<Status, [Status, string]>> = {
  REQUESTED: ["ACCEPTED", "Accept request"],
  ACCEPTED: ["ON_THE_WAY", "Start journey"],
  ON_THE_WAY: ["ARRIVED", "Confirm arrival"],
  ARRIVED: ["ESTIMATE_PENDING", "Submit estimate"],
  ESTIMATE_APPROVED: ["SERVICE_IN_PROGRESS", "Start service"],
  SERVICE_IN_PROGRESS: ["COMPLETED", "Complete service"],
};
export async function workload(id: string) {
  const all = await getDatabase()
    .select({ job: bookings, name: user.name, review: reviews })
    .from(bookings)
    .innerJoin(user, eq(user.id, bookings.owner))
    .leftJoin(reviews, eq(reviews.booking, bookings.id))
    .where(eq(bookings.mechanic, id))
    .orderBy(desc(bookings.created));
  return {
    requests: all.filter((x) => x.job.status === "REQUESTED"),
    active: all.filter(
      (x) =>
        x.job.status !== "REQUESTED" &&
        (steps[x.job.status] ||
          ["ESTIMATE_PENDING", "MECHANIC_ASSIGNED", "DISPUTED"].includes(
            x.job.status,
          )),
    ),
    completed: all.filter((x) =>
      ["COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"].includes(
        x.job.status,
      ),
    ),
    feedback: all.flatMap((x) =>
      x.review &&
      x.review.moderation === "VISIBLE" &&
      x.job.status === "PAYMENT_COMPLETED"
        ? [x.review]
        : [],
    ),
  };
}
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const conflict = () => fail("This record changed. Refresh and try again.", 409);
const ok = () => Response.json({ saved: true });
const field = z.string().trim().min(1).max(180);
const money = z.string().regex(/^[1-9]\d{0,6}$/);
export async function updateWork(id: string, form: FormData) {
  const values = Object.fromEntries(form);
  const action = values.action;
  return getDatabase().transaction(async (tx) => {
    const own = eq(profiles.id, id);
    const [p] = await tx.select().from(profiles).where(own).for("update");
    if (!p) return fail("Finish onboarding first.", 403);
    const revision = p.revision + 1;
    if (action === "resubmit" && p.state === "REJECTED") {
      await tx
        .update(profiles)
        .set({ state: "DRAFT", step: 2, online: false, revision })
        .where(own);
      return ok();
    }
    if (p.state !== "APPROVED") return fail("Approval required.", 403);
    const offers = catalog(p);
    if (action === "advance" || action === "reject") {
      const status = values.status as Status;
      if (
        !z.uuid().safeParse(values.id).success ||
        !Object.hasOwn(steps, status)
      )
        return fail("Invalid request.");
      const next = steps[status];
      if (!next || (action === "reject" && status !== "REQUESTED"))
        return fail("Invalid transition.");
      if (status === "REQUESTED" && !p.online)
        return fail("Go online to manage requests.", 403);
      const estimate = z
        .object({ estimate: money, scope: z.string().trim().min(3).max(500) })
        .safeParse(values);
      if (status === "ARRIVED" && !estimate.success)
        return fail("Enter an amount and inspection findings.");
      const [changed] = await tx
        .update(bookings)
        .set({
          status: action === "reject" ? "REJECTED" : next[0],
          ...(status === "ARRIVED" && estimate.success
            ? {
                estimate: Number(estimate.data.estimate),
                scope: estimate.data.scope,
              }
            : {}),
          ...(status === "SERVICE_IN_PROGRESS"
            ? { completed: new Date() }
            : {}),
        })
        .where(
          and(
            eq(bookings.id, String(values.id)),
            eq(bookings.mechanic, id),
            eq(bookings.status, status),
          ),
        )
        .returning({ id: bookings.id });
      return changed ? ok() : conflict();
    }
    if (String(p.revision) !== values.revision) return conflict();
    if (action === "availability") {
      if (
        !["yes", "no"].includes(String(values.online)) ||
        (!offers.length && values.online === "yes")
      )
        return fail("Add a service before going online.");
      await tx
        .update(profiles)
        .set({ online: values.online === "yes", revision })
        .where(own);
    } else if (action === "service" || action === "delete") {
      const index = offers.findIndex((o) => o.name === values.original);
      if (values.original && index < 0) return conflict();
      if (action === "delete") {
        if (index < 0) return conflict();
        offers.splice(index, 1);
      } else {
        const result = z
          .object({
            name: field,
            description: z.string().trim().max(400),
            price: money.or(z.literal("")),
            types: z.array(z.enum(categories)).min(1).max(categories.length),
          })
          .safeParse({ ...values, types: form.getAll("types") });
        if (!result.success)
          return fail(
            "Choose a service, vehicle categories and a valid optional price.",
          );
        const category = (await listings()).find(
          (c) => c.name === result.data.name,
        );
        if (
          !category ||
          result.data.types.some((t) => !category.types.includes(t))
        )
          return fail("Choose an active category and supported vehicles.");
        if (offers.some((o, i) => i !== index && o.name === result.data.name))
          return fail("Service already listed.");
        offers[index < 0 ? offers.length : index] = result.data;
      }
      const data = {
        ...p.data,
        services: offers.map((o) => o.name).join(", "),
        vehicles: [...new Set(offers.flatMap((o) => o.types))].join(", "),
      };
      await tx
        .update(profiles)
        .set({ offers, data, revision, online: p.online && offers.length > 0 })
        .where(own);
    } else if (action === "area" || action === "bio") {
      const result = (
        action === "area"
          ? z.object({
              address: field,
              location: field,
              point: z
                .string()
                .max(60)
                .refine((v) => !v || !!point(v)),
              radius: z
                .string()
                .regex(/^\d{1,3}$/)
                .refine((v) => +v >= 1 && +v <= 200),
              doorstep: z.enum(["Yes", "No"]),
            })
          : z.object({ bio: z.string().trim().max(400) })
      ).safeParse(values);
      if (!result.success) return fail("Check the fields and coordinates.");
      await tx
        .update(profiles)
        .set({ revision, data: { ...p.data, ...result.data } })
        .where(own);
    } else return fail("Unknown action.");
    return ok();
  });
}
