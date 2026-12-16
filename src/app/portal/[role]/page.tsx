import { Coordinates } from "@/components/Coordinates";
import { otpEnabled } from "@/server/otp";
import { redirect, notFound } from "next/navigation";
import { names } from "@/server/categories";
import { eq } from "drizzle-orm";
import { requirePage } from "@/server/access";
import { profiles } from "@/db/schema";
import { getDatabase } from "@/db";
import { Logout } from "@/components/Logout";
import { Save } from "@/components/Save";
import { Business } from "@/components/Business";
import { categories, stages } from "@/lib/catalog";
import Link from "next/link";
import { baseAddress } from "@/lib/service-area";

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
  const { role } = await params;
  if (role !== "customer" && role !== "mechanic" && role !== "admin") notFound();
  const actor = await requirePage("/portal/" + role, {}, role === "admin" ? "ADMIN" : role === "mechanic" ? "MECHANIC" : "CUSTOMER");
  const db = getDatabase(),
    id = actor.id;
  const header = (
    <header className="flex justify-between">
      <Link href="/">MechNow</Link>
      <Logout />
    </header>
  );
  if (actor.role === "ADMIN") redirect("/admin/dashboard");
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
        defaultValue={name === "address" && actor.role === "MECHANIC" ? baseAddress(data) : data[name] ?? ""}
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
      redirect("/customer/dashboard");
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
    redirect(
      profile.state === "APPROVED"
        ? "/mechanic/dashboard"
        : "/mechanic/verification",
    );
  const services = step === 4 ? await names() : [];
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
      {profile?.note && <p role="status">{profile.note}</p>}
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
            {field("address", "Workshop or base address")}
            {field("location", "Service area or city")}
            <Coordinates initial={data.point} />
            {field("radius", "Coverage radius (km)", "number", 1, 200)}
          </>
        )}
        {step === 6 && (
          <>
            <p>JPEG, PNG or PDF · 1 MB per document</p>
            {upload("photo", "Profile photo (optional)")}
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
