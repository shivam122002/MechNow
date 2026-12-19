import { api } from "@/server/errors";
import { isLanguage } from "@/lib/languages";
import { parseArea } from "@/lib/service-area";
import { applicationOptions } from "@/lib/admin-actions";
import { otpEnabled, mobileCheck } from "@/server/otp";
import { getDatabase } from "@/db";
import { profiles, decisions, vehicles, audit, user } from "@/db/schema";
import { current } from "@/server/profile";
import { readForm } from "@/server/operation";
import { eq } from "drizzle-orm";
import { names } from "@/server/categories";
import { categories, types } from "@/lib/catalog";
import { z } from "zod";

const invalid = () =>
  Response.json(
    { error: "Check all required fields and file sizes." },
    { status: 400 },
  );
const denied = () =>
  Response.json({ error: "This action is unavailable." }, { status: 403 });
const done = () => Response.json({ saved: true });
function handlePOST(req: Request) {
  return postRequest(req);
}
async function postRequest(req: Request) {
  const actor = await current();
  if (!actor) return Response.json({ error: "Login required" }, { status: 401 });
  if (!actor || req.headers.get("origin") !== new URL(req.url).origin)
    return denied();
  if (Number(req.headers.get("content-length")) > 2200000) return Response.json({error:"Upload smaller files, up to 1 MB each."},{status:413});
  const form = await readForm(req, ["services", "vehicles"], ["photo", "identity", "support"]);
  if (!form) return invalid();
  if (form.get("action")==="language") {
    if (actor.role!=="CUSTOMER" && actor.role!=="MECHANIC") return denied();
    const preferredLanguage=form.get("language");
    if (!isLanguage(preferredLanguage)) return invalid();
    const saved=await getDatabase().update(profiles).set({preferredLanguage})
      .where(eq(profiles.id,actor.id)).returning({id:profiles.id});
    return saved.length ? done() : denied();
  }
  if (actor.role !== "ADMIN" && (form.has("decision") || form.get("entity") === "applications")) return denied();
  const read = (key: string) => String(form.get(key) ?? "").trim();
  const db = getDatabase(),
    id = actor.id;
  if (actor.role === "ADMIN") {
    const decision = z
      .enum(["DRAFT", "UNDER_REVIEW", "APPROVED", "REJECTED", "SUSPENDED"])
      .safeParse(read("decision"));
    const applicant = read("id"),
      note = read("note");
    if (!decision.success || !applicant) return invalid();
    if (note.length < 3 || note.length > 500)
      return Response.json({error: "Provide a reason between 3 and 500 characters."}, {status: 400});
    const state = decision.data;
    return db.transaction(async (tx) => {
      const [target] = await tx
        .select({ role: user.role })
        .from(user)
        .where(eq(user.id, applicant))
        .for("share");
      if (target?.role !== "MECHANIC") return denied();
      const [row] = await tx
        .select()
        .from(profiles)
        .where(eq(profiles.id, applicant))
        .for("update");
      if (!row) return denied();
      if ((form.has("expectedState") && read("expectedState") !== row.state) ||
          !applicationOptions(row.state).includes(state))
        return Response.json({ error: "Application changed or decision unavailable. Refresh before continuing." }, { status: 409 });
      await tx
        .update(profiles)
        .set({
          state,
          note,
          ...(state === "DRAFT" ? { step: 2 } : {}),
          online: false,
          revision: row.revision + 1,
        })
        .where(eq(profiles.id, applicant));
      await tx.insert(decisions).values({ actor: id, applicant, state, note });
      await tx
        .insert(audit)
        .values({
          actor: id,
          action: state === "DRAFT" ? "INFORMATION_REQUESTED" : row.state === "SUSPENDED" ? "REACTIVATED" : state,
          entity: "applications",
          target: applicant,
          note,
        });
      return done();
    });
  }
  return db.transaction(async (tx) => {
    await tx.insert(profiles).values({ id }).onConflictDoNothing();
    const [row] = await tx
      .select()
      .from(profiles)
      .where(eq(profiles.id, id))
      .for("update");
    if (actor.role === "CUSTOMER" && row.state === "COMPLETE") {
      const registration = read("registration")
          .toUpperCase()
          .replace(/\s/g, ""),
        model = read("model");
      if (
        !/^(?=.*[A-Z0-9])[A-Z0-9-]{4,18}$/.test(registration) ||
        !model ||
        model.length > 80
      )
        return invalid();
      const result = await tx
        .insert(vehicles)
        .values({ owner: id, registration, model })
        .onConflictDoNothing()
        .returning();
      return result.length
        ? done()
        : Response.json(
            { error: "Registration already recorded." },
            { status: 409 },
          );
    }
    if (row.state !== "DRAFT" || Number(read("step")) !== row.step)
      return denied();
    const { data, files, step } = row;
    if (read("back") && step > 2) {
      await tx
        .update(profiles)
        .set({ step: step - 1 })
        .where(eq(profiles.id, id));
      return done();
    }
    const customer = actor.role === "CUSTOMER";
    if (customer && otpEnabled() && !data.mobileVerified) {
      if (!actor.mobile) return denied();
      const code = read("code");
      if (!code) {
        if (Number(data.sentAt || 0) > Date.now() - 60000)
          return Response.json(
            { error: "Wait one minute before requesting another code." },
            { status: 429 },
          );
        const sent=await mobileCheck(actor.mobile).catch(()=>false);
        if(!sent)return Response.json({error:"Could not send a code. Please try again later."},{status:503});
        data.attempts = "0";
        data.sentAt = String(Date.now());
      } else {
        if (
          !/^\d{4,8}$/.test(code) ||
          !data.sentAt ||
          Number(data.attempts || 0) >= 5
        )
          return invalid();
        const verified=await mobileCheck(actor.mobile,code).catch(()=>null);
        if(verified===null)return Response.json({error:"Verification unavailable. Please retry later."},{status:503});
        if(!verified){
          data.attempts = String(Number(data.attempts || 0) + 1);
          await tx.update(profiles).set({ data }).where(eq(profiles.id, id));
          return Response.json(
            { error: "Invalid or expired code." },
            { status: 400 },
          );
        }
        data.mobileVerified = "yes";
      }
      await tx.update(profiles).set({ data }).where(eq(profiles.id, id));
      return done();
    }
    const services = step === 4 ? await names() : [];
    const fields = customer
      ? ["address", "location"]
      : [
          [],
          [],
          ["type", "business", "detail"],
          ["years", "specialization"],
          ["services", "vehicles"],
          [],
          [],
          [],
        ][step];
    for (const key of fields) {
      const values = form.getAll(key).map((v) => String(v).trim());
      const options =
        key === "services"
          ? services
          : key === "vehicles"
            ? categories
            : key === "type"
              ? types
              : null;
      if (
        !values.length || new Set(values).size !== values.length ||
        values.some(
          (v) => !v || v.length > 180 || (options && !options.includes(v)),
        )
      )
        return invalid();
      data[key] = values.join(", ");
    }
    if (step === 3 && !/^([0-9]|[1-5][0-9]|60)$/.test(data.years))
      return invalid();
    if (!customer && step === 5) {
      const area = parseArea(data, form);
      if (!area.values) return Response.json({ error: area.error }, { status: 400 });
      Object.assign(data, area.values);
    }
    for (const key of customer
      ? ["photo"]
      : step === 6
        ? ["identity", "support", "photo"]
        : []) {
      const file = form.get(key);
      if (!(file instanceof File) || !file.size) {
        if (!customer && key !== "photo" && !files[key]) return invalid();
        continue;
      }
      if (file.size > 1000000) return Response.json({error:"Choose a file up to 1 MB."},{status:413});
      const bytes = Buffer.from(await file.arrayBuffer());
      const mime =
        bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
          ? "image/png"
          : bytes.subarray(0, 3).toString("hex") === "ffd8ff"
            ? "image/jpeg"
            : !customer &&
                key !== "photo" &&
                bytes.subarray(0, 5).toString() === "%PDF-"
              ? "application/pdf"
              : null;
      if (!mime) return invalid();
      files[key] = "data:" + mime + ";base64," + bytes.toString("base64");
    }
    await tx
      .update(profiles)
      .set({
        data,
        files,
        step: step + 1,
        ...(!customer && step === 7
          ? { submitted: new Date(), note: null }
          : {}),
        state: customer
          ? "COMPLETE"
          : step === 7
            ? "PENDING_VERIFICATION"
            : "DRAFT",
      })
      .where(eq(profiles.id, id));
    return done();
  });
}

export const POST = api("profile","POST",handlePOST);
