import { current } from "@/server/profile";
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
import { z } from "zod";
const invalid = (
  error = "Check the details or refresh the page.",
  status = 400,
) => Response.json({ error }, { status });
export async function POST(req: Request) {
  const actor = await current();
  if (
    actor?.role !== "ADMIN" ||
    req.headers.get("origin") !== new URL(req.url).origin
  )
    return invalid("Access denied", 403);
  if (Number(req.headers.get("content-length")) > 1100000)
    return invalid("Maximum upload is 1 MB.");
  const form = await req.formData().catch(() => null);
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
        const name = read("name"),
          description = read("description"),
          types = form.getAll("types").map(String),
          active = read("active") === "yes";
        if (
          !/^[\p{L}\d][\p{L}\d &()/-]{1,79}$/u.test(name) ||
          description.length > 500 ||
          !types.length ||
          types.length > categories.length ||
          types.some((t) => !categories.includes(t))
        )
          return invalid();
        const values = { name, description, types, active };
        if (id) {
          if (!z.uuid().safeParse(id)) return invalid();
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
      } else if (!z.uuid().safeParse(id)) return invalid();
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
          if (
            !old ||
            ["OPEN", "UNDER_REVIEW", "RESOLVED"].indexOf(old.status) !==
              ["UNDER_REVIEW", "RESOLVED", "CLOSED"].indexOf(action) ||
            old.status === "CLOSED"
          )
            return invalid();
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
export async function GET(req: Request) {
  const actor = await current();
  if (actor?.role !== "ADMIN") return new Response(null, { status: 403 });
  const q = new URL(req.url).searchParams,
    id = q.get("id") || "",
    key = q.get("key") || "";
  const db = getDatabase();
  let data: string | null | undefined;
  if (key === "evidence" && z.uuid().safeParse(id)) {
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
