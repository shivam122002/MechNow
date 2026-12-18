import { BadgeCheck, CloudCheck, Wrench } from "lucide-react";
import { SetupUpload } from "@/components/SetupUpload";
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
import { dashboard } from "@/server/access";

function Progress({step,total}:{step:number;total:number}){
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
      {total===3?<span className="inline-flex items-center gap-1.5 text-brand-700"><BadgeCheck size={18}/> Email verified</span>:<span className="text-brand-700">Mechanic application</span>}
      <span className="text-muted">Step {step} of {total}</span>
    </div>
    <div role="progressbar" aria-label="Setup progress" aria-valuenow={step} aria-valuemin={0} aria-valuemax={total} className="flex gap-1.5">
      {Array.from({length:total},(_,i)=><span key={i} className={"h-1.5 flex-1 rounded-full "+(i<step?"bg-brand-600":"bg-slate-200")}/>)}
    </div>
  </div>;
}

const layout="mx-auto my-4 w-[calc(100%-1.5rem)] max-w-2xl space-y-6 rounded-2xl border border-line bg-white p-5 shadow-card [overflow-wrap:anywhere] sm:my-10 sm:p-8";
const heading="text-2xl font-bold tracking-tight text-ink";

function summary(data: Record<string, string>) {
  return (
    <dl>
      {Object.entries(data).filter(([key])=>key!=="point").map(([k, v]) => (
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
    <header className="flex items-center justify-between gap-3 border-b border-line pb-4">
      <Link href={dashboard(actor.role)} className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-xl font-extrabold text-ink">
        <Wrench size={34} className="rounded-xl bg-brand-600 p-2 text-white"/>MechNow
      </Link>
      <div className="shrink-0 whitespace-nowrap text-sm font-semibold text-muted hover:text-brand-700 [&_button]:min-h-11"><Logout /></div>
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
        placeholder={name==="address"?"House number, street or landmark":name==="location"?"Enter your area or city":name==="specialization"?"e.g. Bike repairs":undefined}
        maxLength={180}
        defaultValue={name === "address" && actor.role === "MECHANIC" ? baseAddress(data) : data[name] ?? ""}
        required
      />
    </label>
  );
  const upload = (key:string,label:string) => <SetupUpload name={key} label={label} saved={Boolean(profile?.files[key])}/>;
  if (actor.role === "CUSTOMER") {
    if (profile?.state === "COMPLETE") {
      redirect("/customer/dashboard");
    }
    if (otpEnabled() && !data.mobileVerified)
      return (
        <main className={layout}>
          {header}
          <Progress step={2} total={3}/><h1 className={heading}>Verify mobile</h1>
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
      <main className={layout}>
        {header}
        <Progress step={3} total={3}/>
        <div><h1 className={heading}>Set up your profile</h1>
          <p className="mt-1 text-sm text-muted">We’ll use this address for bookings. You can change it for each request.</p>
        </div>
        <Save label="Finish setup">
          <input type="hidden" name="step" value="2" />
          {upload("photo", "Profile photo")}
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
    <fieldset className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
      <legend className="mb-2 font-bold capitalize">{name}</legend>
      {items.map((item) => (
        <label key={item} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-line px-3 py-2 text-sm hover:border-brand-600 has-checked:border-brand-600 has-checked:bg-brand-50 has-checked:text-brand-700 focus-within:ring-2 focus-within:ring-brand-600">
          <input
            type="checkbox" className="shrink-0"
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
    <main className={layout}>
      {header}
      <Progress step={step} total={7}/>
      {profile?.note && <p role="status">{profile.note}</p>}
      <div>
        <h1 className={heading}>{stages[step - 1]}</h1>
        {step===4 && <p className="mt-1 text-sm text-muted">Choose at least one service and one vehicle type.</p>}
      </div>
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
            {upload("photo", "Profile photo")}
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
      <p className="flex items-center justify-center gap-2 text-sm text-muted"><CloudCheck size={18} className="shrink-0 text-brand-700"/>You can resume from your last saved step.</p>
    </main>
  );
}
