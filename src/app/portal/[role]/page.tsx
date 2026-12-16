import { Coordinates } from "@/components/Coordinates";
import { otpEnabled } from "@/server/otp";
import { notFound, redirect } from "next/navigation";
import { eq, desc, inArray } from "drizzle-orm";
import { current } from "@/server/profile";
import { profiles, user, decisions, vehicles } from "@/db/schema";
import { getDatabase } from "@/db";
import { Logout } from "@/components/Logout";
import { Save } from "@/components/Save";
import { Business } from "@/components/Business";
import { services, categories, stages } from "@/lib/catalog";
import Link from "next/link";

function summary(data: Record<string, string>) {
  return (
    <dl>
      {Object.entries(data).map(([k, v]) => (
        <div className="border-b border-line py-2" key={k}>
          <dt className="capitalize text-muted">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
export default async function Portal({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const actor = await current();
  if (!actor) redirect("/login");
  if ((await params).role !== actor.role.toLowerCase()) notFound();
  const db = getDatabase(),
    id = actor.id;
  const header = (
    <header className="flex justify-between">
      <Link href="/">MechNow</Link>
      <Logout />
    </header>
  );
  if (actor.role === "ADMIN") {
    const rows = await db
      .select({
        profile: profiles,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
      })
      .from(profiles)
      .innerJoin(user, eq(profiles.id, user.id))
      .where(
        inArray(profiles.state, [
          "PENDING_VERIFICATION",
          "REJECTED",
          "APPROVED",
          "SUSPENDED",
        ]),
      );
    const history = await db
      .select()
      .from(decisions)
      .orderBy(desc(decisions.created));
    return (
      <main className="panel space-y-5">
        {header}
        <h1>Mechanic applications</h1>
        {!rows.length && <p>No applications yet.</p>}
        {rows.map(({ profile: p, name, email, mobile }) => (
          <details key={p.id}>
            <summary>
              {name} · {p.state}
            </summary>
            <p>
              {email} {mobile}
            </p>
            {summary(p.data)}
            {Object.entries(p.files).map(([key, url]) => (
              <a
                className="block py-3"
                key={key}
                download={
                  key +
                  (url.startsWith("data:application")
                    ? ".pdf"
                    : url.startsWith("data:image/png")
                      ? ".png"
                      : ".jpg")
                }
                href={url}
              >
                Download {key} document
              </a>
            ))}
            {history
              .filter((h) => h.applicant === p.id)
              .map((h) => (
                <p key={h.id}>
                  {h.created.toISOString()} · {h.actor} · {h.state} · {h.note}
                </p>
              ))}
            {p.state !== "REJECTED" && (
              <Save label="Record decision">
                <input type="hidden" name="id" value={p.id} />
                <label>
                  Decision
                  <select className="field" name="decision">
                    {p.state !== "APPROVED" && (
                      <option value="APPROVED">Approve</option>
                    )}
                    {p.state === "PENDING_VERIFICATION" && (
                      <option value="REJECTED">Reject</option>
                    )}
                    {p.state === "APPROVED" && (
                      <option value="SUSPENDED">Suspend</option>
                    )}
                  </select>
                </label>
                <label>
                  Reason shared with applicant
                  <input className="field" name="note" required />
                </label>
              </Save>
            )}
          </details>
        ))}
      </main>
    );
  }
  const [profile] = await db.select().from(profiles).where(eq(profiles.id, id));
  const data = profile?.data ?? {},
    step = profile?.step ?? 2;
  const field = (
    name: string,
    label: string,
    type = "text",
    min = 0,
    max = 60,
  ) => (
    <label>
      {label}
      <input
        className="field"
        name={name}
        type={type}
        min={min}
        max={max}
        maxLength={180}
        defaultValue={data[name]}
        required
      />
    </label>
  );
  const upload = (key: string, label: string) => (
    <label>
      {label}
      <input
        className="field"
        type="file"
        accept={
          key === "photo"
            ? "image/jpeg,image/png"
            : "image/jpeg,image/png,application/pdf"
        }
        name={key}
        required={key !== "photo" && !profile?.files[key]}
      />
    </label>
  );
  if (actor.role === "CUSTOMER") {
    if (profile?.state === "COMPLETE") {
      const garage = await db
        .select()
        .from(vehicles)
        .where(eq(vehicles.owner, id));
      return (
        <main className="panel space-y-4">
          {header}
          <h1>Welcome, {actor.name}</h1>
          <p>
            {data.address} · {data.location}
          </p>
          <Link href="/find-mechanic">Find a mechanic</Link>
          <h2>My vehicles</h2>
          {garage.map((v) => (
            <p key={v.id}>
              {v.model} · {v.registration}
            </p>
          ))}
          <Save label="Add vehicle">
            {field("registration", "Registration number")}
            {field("model", "Make and model")}
          </Save>
        </main>
      );
    }
    if (otpEnabled() && !data.mobileVerified)
      return (
        <main className="panel space-y-4">
          {header}
          <h1>Step 2 · Verify mobile</h1>
          <p>
            Email verified. Request a code for your registered mobile number.
          </p>
          {data.sentAt && (
            <Save label="Verify code">
              <input type="hidden" name="step" value="2" />
              {field("code", "Mobile verification code")}
            </Save>
          )}
          <Save label="Send verification code">
            <input type="hidden" name="step" value="2" />
            <span>Codes can be requested once per minute.</span>
          </Save>
        </main>
      );
    return (
      <main className="panel space-y-4">
        {header}
        <p>Step 3 of 3 · Email verified</p>
        <h1>Set up your profile</h1>
        <Save label="Finish setup">
          <input type="hidden" name="step" value="2" />
          {upload("photo", "Profile photo (optional, up to 1 MB)")}
          {field("address", "Default address")}
          {field("location", "Area or city")}
        </Save>
      </main>
    );
  }
  if (profile && profile.state !== "DRAFT")
    return (
      <main className="panel space-y-4">
        {header}
        <h1>
          {profile.state === "APPROVED"
            ? "Mechanic dashboard"
            : "Application status"}
        </h1>
        <p>{profile.state.replaceAll("_", " ")}</p>
        <p>{profile.note || "Your application is waiting for review."}</p>
        {summary(data)}
      </main>
    );
  const choices = (name: string, items: string[]) => (
    <fieldset className="grid gap-2 sm:grid-cols-2">
      <legend className="mb-2 font-bold capitalize">{name}</legend>
      {items.map((item) => (
        <label key={item}>
          <input
            type="checkbox"
            name={name}
            value={item}
            defaultChecked={data[name]?.split(", ").includes(item)}
          />{" "}
          {item}
        </label>
      ))}
    </fieldset>
  );
  return (
    <main className="panel space-y-4">
      {header}
      <p>Mechanic application · Step {step} of 7</p>
      <progress className="w-full accent-brand-600" value={step} max={7} />
      <h1>{stages[step - 1]}</h1>
      <Save
        back={step > 2}
        label={step === 7 ? "Submit application" : "Save and continue"}
      >
        <input type="hidden" name="step" value={step} />
        {step === 2 && <Business data={data} />}
        {step === 3 && (
          <>
            {field("years", "Years of experience", "number")}
            {field("specialization", "Specialization")}
          </>
        )}
        {step === 4 && (
          <>
            {choices("services", services)}
            {choices("vehicles", categories)}
          </>
        )}
        {step === 5 && (
          <>
            {field("location", "Service area or city")}
            <Coordinates initial={data.point} />
            {field("radius", "Coverage radius (km)", "number", 1, 200)}
          </>
        )}
        {step === 6 && (
          <>
            <p>JPEG, PNG or PDF · 1 MB per document</p>
            {upload("identity", "Proof of identity")}
            {upload("support", "Supporting document")}
          </>
        )}
        {step === 7 && (
          <>
            <p>
              {actor.name} · {actor.email} · {actor.mobile}
            </p>
            {summary(data)}
            <p>Identity and supporting documents attached.</p>
          </>
        )}
      </Save>
      <p>Each saved step is available when you sign back in.</p>
    </main>
  );
}
