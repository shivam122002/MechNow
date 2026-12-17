import { and, eq, gt, getTableColumns, inArray, sql } from "drizzle-orm";
import { batches, batchSize } from "./queries";
import { changeBooking, rejectionNotes, steps } from "./booking";
export { steps };
import { audit, bookings, profiles, user, reviews, type Offer } from "@/db/schema";
import { getDatabase } from "@/db";
import { listings } from "./categories";
import { categories } from "@/lib/catalog";
import { parseArea } from "@/lib/service-area";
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
function jobColumns() {
  const shareLocation = inArray(bookings.status, [
    "ACCEPTED","ON_THE_WAY","ARRIVED","ESTIMATE_PENDING","ESTIMATE_APPROVED","SERVICE_IN_PROGRESS",
  ]);
  return {
      ...getTableColumns(bookings),
      address: sql<string | null>`case when ${shareLocation} then ${bookings.address} end`,
      servicePoint: sql<string | null>`case when ${shareLocation} then ${bookings.servicePoint} end`,
     locationData: sql<typeof bookings.$inferSelect.locationData>`case when ${shareLocation} then ${bookings.locationData} end` };
}
export async function workload(id:string) {
  const all = await batches(after => getDatabase().select({ job:jobColumns(), name: user.name, review: reviews, notes: rejectionNotes })
    .from(bookings)
    .innerJoin(user, eq(user.id, bookings.owner))
    .leftJoin(reviews, eq(reviews.booking, bookings.id))
    .where(and(eq(bookings.mechanic, id), after ? gt(bookings.id, after) : undefined))
    .orderBy(bookings.id).limit(batchSize), row => row.job.id);
  all.sort((a,b) => b.job.created.getTime() - a.job.created.getTime());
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
export async function mechanicBooking(id:string, mechanic:string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [row]=await getDatabase().select({job:jobColumns(),online:profiles.online,name:user.name,review:reviews,notes:rejectionNotes}).from(bookings).innerJoin(profiles,and(eq(profiles.id,bookings.mechanic),eq(profiles.state,"APPROVED"))).innerJoin(user,eq(user.id,bookings.owner)).leftJoin(reviews,eq(reviews.booking,bookings.id)).where(and(eq(bookings.id,id),eq(bookings.mechanic,mechanic))).limit(1);
  if (!row) return null;
  const events=await getDatabase().select({
    action:audit.action, at:sql<Date>`max(${audit.created})`.mapWith(audit.created),
  }).from(audit).where(and(eq(audit.entity,"bookings"),eq(audit.target,row.job.id)))
    .groupBy(audit.action).limit(32);
  return {...row,events};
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
      return changeBooking(tx, { role: "MECHANIC", id, online: p.online }, values);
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
            types: z.array(z.enum(categories)).min(1).max(categories.length)
              .refine(types => new Set(types).size === types.length),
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
      const data = { ...p.data };
      if (action === "area") {
        const result = parseArea(data, form);
        if (!result.values) return fail(result.error);
        if (values.doorstep !== "Yes" && values.doorstep !== "No")
          return fail("Select whether you offer doorstep service.");
        Object.assign(data, result.values, { doorstep: values.doorstep });
      } else {
        const bio = z.string().trim().max(400).safeParse(values.bio);
        if (!bio.success) return fail("Enter a bio of up to 400 characters.");
        data.bio = bio.data;
      }
      const photo=form.get("photo");
      let files;
      if(action==="bio" && photo instanceof File && photo.size){
        if(photo.size>1000000)return fail("Choose a photo up to 1 MB.");
        const bytes=Buffer.from(await photo.arrayBuffer());
        const header=bytes.subarray(0,8).toString("hex");
        const mime=header==="89504e470d0a1a0a"?"image/png":header.startsWith("ffd8ff")?"image/jpeg":null;
        if(!mime)return fail("Choose a PNG or JPEG photo.");
        files={...p.files,photo:"data:"+mime+";base64,"+bytes.toString("base64")};
      }
      await tx.update(profiles).set({ revision, data, files }).where(own);
    } else return fail("Unknown action.");
    return ok();
  });
}
