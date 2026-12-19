import { api } from "@/server/errors";
import { current } from "@/server/profile";
import { readForm } from "@/server/operation";
import { getDatabase } from "@/db";
import {
  audit,
  bookings,
  complaints,
  profiles,
  restrictions,
  reviews,
  serviceCategories,
  session,
  user,
} from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { categories } from "@/lib/catalog";
import { nextComplaintStatus } from "@/lib/admin-actions";
import { z } from "zod";
const invalid = (
  error = "Check the details or refresh the page.",
  status = 400,
) => Response.json({ error }, { status });
function handlePOST(req: Request) {
  return postRequest(req);
}
async function postRequest(req: Request) {
  const actor = await current();
  if (!actor) return Response.json({ error: "Login required" }, { status: 401 });
  if (
    actor?.role !== "ADMIN" ||
    req.headers.get("origin") !== new URL(req.url).origin
  )
    return invalid("Access denied", 403);
  if (Number(req.headers.get("content-length")) > 1100000)
    return invalid("Maximum upload is 1 MB.");
  const form = await readForm(req, ["types"], ["evidence"]);
  if (!form) return invalid();
  const read = (k: string) => String(form.get(k) ?? "").trim();
  const action = read("action"),
    id = read("id"),
    note = read("note"),
    entity = read("entity");
  if (!action || note.length < 3 || note.length > 500)
    return invalid("Provide a reason between 3 and 500 characters.");
  const file = form.get("evidence");
  let evidence = null;
  if (file instanceof File && file.size) {
    if (file.size > 1000000) return invalid("Maximum upload is 1 MB.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const type =
      bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
        ? "image/png"
        : bytes.subarray(0, 3).toString("hex") === "ffd8ff"
          ? "image/jpeg"
          : bytes.subarray(0, 5).toString() === "%PDF-"
            ? "application/pdf"
            : null;
    if (!type) return invalid("Use a PNG, JPEG or PDF.");
    evidence = "data:" + type + ";base64," + bytes.toString("base64");
  }
  return getDatabase()
    .transaction(async (tx) => {
      let target = id,
        metadata = note;
      if (
        entity === "customers" &&
        ["SUSPEND", "REACTIVATE"].includes(action)
      ) {
        const [customer] = await tx
          .select({ id: user.id })
          .from(user)
          .where(and(eq(user.id, id), eq(user.role, "CUSTOMER")))
          .for("update");
        if (!customer) return invalid();
        const suspended = action === "SUSPEND";
        const [old] = await tx
          .select()
          .from(restrictions)
          .where(eq(restrictions.id, id));
        if (!!old?.suspended === suspended) return invalid();
        await tx
          .insert(restrictions)
          .values({ id, suspended })
          .onConflictDoUpdate({ target: restrictions.id, set: { suspended } });
        if (suspended) await tx.delete(session).where(eq(session.userId, id));
      } else if (entity === "services" && action === "SAVE") {
        const name = read("name").replace(/\s+/g, " "),
          description = read("description"),
          types = form.getAll("types").map(String),
          active = read("active") === "yes";
        if (
          !/^[\p{L}\d][\p{L}\d &()/-]{1,79}$/u.test(name) ||
          description.length > 500 ||
          !types.length ||
          types.length > categories.length ||
          new Set(types).size !== types.length ||
          (form.has("active") && !active) ||
          types.some((t) => !categories.includes(t))
        )
          return invalid();
        if (id && !z.uuid().safeParse(id).success) return invalid("Invalid category reference.");
        // The existing unique constraint only compares exact strings. Serialize
        // equivalent names across concurrent admin creates and renames.
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext('service_categories'), hashtext(lower(${name})))`);
        const [duplicate] = await tx.select({ id: serviceCategories.id })
          .from(serviceCategories)
          .where(sql`lower(regexp_replace(trim(${serviceCategories.name}), '[[:space:]]+', ' ', 'g')) = lower(${name})
            and ${serviceCategories.id}::text <> ${id}`).limit(1);
        if (duplicate) return invalid("A category with this name already exists.", 409);
        const values = { name, description, types, active };
        if (id) {
          const [old] = await tx
            .select()
            .from(serviceCategories)
            .where(eq(serviceCategories.id, id))
            .for("update");
          if (!old) return invalid();
          if (old.name !== name) {
            const [used] = await tx
              .select({ id: profiles.id })
              .from(profiles)
              .where(
                sql`${old.name}=any(string_to_array(${profiles.data}->>'services',', '))`,
              )
              .limit(1);
            if (used)
              return invalid(
                "This name is used by a mechanic. Disable this category and create a new one.",
              );
          }
          await tx
            .update(serviceCategories)
            .set(values)
            .where(eq(serviceCategories.id, id));
        } else {
          const [result] = await tx
            .insert(serviceCategories)
            .values(values)
            .onConflictDoNothing()
            .returning();
          if (!result) return invalid("This category exists.");
          target = result.id;
        }
        metadata = JSON.stringify(values) + " " + note;
      } else if (!z.uuid().safeParse(id).success) return invalid("Invalid record reference.");
      else if (
        entity === "reviews" &&
        ["REPORTED", "HIDDEN", "VISIBLE"].includes(action)
      ) {
        const [old] = await tx
          .select()
          .from(reviews)
          .where(eq(reviews.booking, id))
          .for("update");
        if (!old || old.moderation === action) return invalid();
        await tx
          .update(reviews)
          .set({ moderation: action })
          .where(eq(reviews.booking, id));
      } else if (entity === "complaints") {
        if (action === "OPEN") {
          const [job] = await tx
            .select({ id: bookings.id })
            .from(bookings)
            .where(eq(bookings.id, id));
          if (!job) return invalid();
          const [row] = await tx
            .insert(complaints)
            .values({
              assigned: actor.id,
              booking: id,
              description: note,
              evidence,
            })
            .returning({ id: complaints.id });
          target = row.id;
        } else {
          const [old] = await tx
            .select({ status: complaints.status })
            .from(complaints)
            .where(eq(complaints.id, id))
            .for("update");
          if (!old) return invalid("Complaint unavailable.", 404);
          if (nextComplaintStatus(old.status) !== action)
            return invalid("Complaint status changed or step unavailable. Refresh to continue.", 409);
          await tx
            .update(complaints)
            .set({
              assigned: actor.id,
              status: action,
              ...(action === "RESOLVED" ? { resolution: note } : {}),
            })
            .where(eq(complaints.id, id));
        }
      } else return invalid();
      await tx
        .insert(audit)
        .values({ actor: actor.id, action, entity, target, note: metadata });
      return Response.json({ saved: true, target });
    })
    .catch((e) => {
      if (e.cause?.code === "23505") return invalid("Name already in use.");
      throw e;
    });
}
function handleGET(req: Request) {
  return getRequest(req);
}
async function getRequest(req: Request) {
  const actor = await current();
  if (!actor) return Response.json({ error: "Login required" }, { status: 401 });
  if (actor?.role !== "ADMIN") return new Response(null, { status: 403 });
  const q = new URL(req.url).searchParams,
    id = q.get("id") || "",
    key = q.get("key") || "";
  const db = getDatabase();
  let data: string | null | undefined;
  if (key === "evidence" && z.uuid().safeParse(id).success) {
    const [row] = await db
      .select({ data: complaints.evidence })
      .from(complaints)
      .where(eq(complaints.id, id));
    data = row?.data;
  } else if (["identity", "support", "photo"].includes(key)) {
    const [row] = await db
      .select({ data: sql<string>`${profiles.files}->>${key}` })
      .from(profiles)
      .innerJoin(user, eq(user.id, profiles.id))
      .where(and(eq(profiles.id, id), eq(user.role, "MECHANIC")));
    data = row?.data;
  }
  if (!data) return new Response(null, { status: 404 });
  const [prefix, bytes] = data.split(",");
  return new Response(Buffer.from(bytes, "base64"), {
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Type": "application/octet-stream",
      "Content-Disposition":
        "attachment; filename=" +
        key +
        (prefix.includes("pdf")
          ? ".pdf"
          : prefix.includes("png")
            ? ".png"
            : ".jpg"),
    },
  });
}

export const POST = api("admin","POST",handlePOST);
export const GET = api("admin","GET",handleGET);
