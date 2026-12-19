import { enabled } from "@/server/translation-provider";
import { LanguageSetting } from "@/components/LanguageSetting";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { coverage } from "@/lib/service-area";
import { Suspense } from "react";
import Loading from "@/components/PortalLoading";
import Image from "next/image";
import {
  Inbox,
  BriefcaseBusiness,
  CheckCheck,
  Wallet,
  Radio,
  ArrowUpRight,
} from "lucide-react";
import { eq, desc } from "drizzle-orm";
import { getDatabase } from "@/db";
import { profiles, decisions } from "@/db/schema";
import { requirePage } from "@/server/access";
import { catalog, workload } from "@/server/work";
import { Shell } from "@/components/customer/Shell";
import { Action } from "@/components/customer/Action";
import { Card } from "@/components/ui/card";
import { Jobs } from "@/components/mechanic/Jobs";
import { Business } from "@/components/mechanic/Business";
import { mechanicFinancials } from "@/server/payments";
import { LiveTracking } from "@/components/LiveTracking";
const pages = [
  "dashboard",
  "requests",
  "active",
  "completed",
  "services",
  "area",
  "availability",
  "earnings",
  "transactions",
  "reviews",
  "profile",
  "verification",
  "settings",
  "help",
];
const money=(n:number)=>"₹"+n.toLocaleString("en-IN");
const date=(d:Date)=>d.toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"})+" IST";

export default async function Workspace({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ saved?: string; q?: string }>;
}) {
  const { section } = await params;
  if (!pages.includes(section)) notFound();
  const actor = await requirePage("/mechanic/" + section, await searchParams, "MECHANIC");
  const [p] = await getDatabase()
    .select()
    .from(profiles)
    .where(eq(profiles.id, actor.id));
  if (!p || (p.state === "DRAFT" && section !== "verification"))
    redirect("/portal/mechanic");
  if (section === "dashboard" && p.state !== "APPROVED") redirect("/mechanic/verification");
  return (
    <Suspense fallback={<Loading />}>
      <Content {...{ actor, section, p, searchParams }} />
    </Suspense>
  );
}

async function Content({ actor, section, p, searchParams }: {
  actor: Awaited<ReturnType<typeof requirePage>>;
  section: string;
  p: typeof profiles.$inferSelect; searchParams: Promise<{saved?: string; q?: string}>;
}) {
  const approved = p.state === "APPROVED",
    d = p.data,
    offers = catalog(p),
    state = p.state.replaceAll("_", " ");
  const { requests, active, completed, feedback } = approved
    ? await workload(actor.id)
    : { requests: [], active: [], completed: [], feedback: [] };
  const cash=completed.filter(({job})=>job.status==="COMPLETED" && Number(job.estimate)>0);
  const due=cash.reduce((sum,{job})=>sum+(job.estimate??0),0);
  const [decision]=section==="verification" ? await getDatabase().select({at:decisions.created})
    .from(decisions).where(eq(decisions.applicant,actor.id)).orderBy(desc(decisions.created)).limit(1):[];
  const finances = approved && ["dashboard","earnings","transactions"].includes(section)
    ? await mechanicFinancials(actor.id) : {rows:[],totals:{total:0,gross:0,fee:0,net:0}};
  const { saved, q: search } = await searchParams;
  const q = typeof search === "string" ? search.trim().slice(0, 100) : "";
  const revisions = active.filter(({ job, notes }) => job.status === "ARRIVED" && notes.round > 0).length;
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hourCycle: "h23",
      timeZone: "Asia/Kolkata",
    }).format(new Date()),
  );
  const revision = <input type="hidden" name="revision" value={p.revision} />;
  const availability = (
    <Card
      className={
        "flex flex-wrap items-center justify-between gap-4 border-2 p-5 " +
        (p.online ? "border-brand-200 bg-brand-50/40" : "border-line")
      }
    >
      <div className="flex items-center gap-4">
        <Radio className={p.online ? "text-brand-600" : "text-muted"} />
        <div>
          <h2 className="font-bold">{p.online ? "Online" : "Offline"}</h2>
          <p className="text-sm text-muted">
            {!offers.length
              ? "Add a service to go online."
              : p.online
                ? "Customers can find you and send requests."
                : "Go online to receive new requests."}
          </p>
        </div>
      </div>
      <Action
        mechanic
        action="availability"
        disabled={!approved || !offers.length}
        label={p.online ? "Go offline" : "Go online"}
        to={section}
      >
        {revision}
        <input type="hidden" name="online" value={p.online ? "no" : "yes"} />
      </Action>
    </Card>
  );
  const queue =
    section === "requests"
      ? requests
      : section === "active"
        ? active
        : completed;
  const stats = [
    ["New requests", requests.length, Inbox, "requests"],
    ["Active jobs", active.length, BriefcaseBusiness, "active"],
    ["Completed jobs", completed.length, CheckCheck, "completed"],
    ["Total earnings", money(finances.totals.net), Wallet, "earnings"],
  ] as const;
  const restricted =
    !approved &&
    !["verification", "profile", "help", "settings"].includes(section);
  return (
    <Shell
      section={section}
      mechanic={{ count: requests.length + revisions, revisions }}
      name={actor.name}
      photo={p.files.photo}
      area={state}
      homeHref="/mechanic/dashboard"
    >
      {saved && (
        <p role="status" className="rounded-xl bg-brand-50 p-3 text-brand-700">
          {section==="profile"?"Profile updated":"Changes saved"}
        </p>
      )}
      {(restricted || section === "verification") && (
        <Card className="space-y-4 p-6">
          <h1 className="text-xl font-bold">Verification status</h1>
          <p className="font-semibold">{state}</p>
          <p>Submitted · {p.submitted?date(p.submitted):"Not recorded"}</p>
          {decision && <p>Last review · {date(decision.at)}</p>}
          <h2 className="font-bold">Application documents</h2>
          <p>Identity document · {p.files.identity?"Submitted":"Not on file"}</p>
          <p>Supporting document · {p.files.support?"Submitted":"Not on file"}</p>
          {p.note && <p>Reviewer note · {p.note}</p>}
          {!approved && <p>Business tools require approval.</p>}
          {p.state === "REJECTED" && (
            <Action
              mechanic
              action="resubmit"
              label="Revise application"
              to="dashboard"
            />
          )}
          {p.state === "DRAFT" && (
            <Link href="/portal/mechanic">Continue application</Link>
          )}
        </Card>
      )}
      {!restricted && (
        <>
          {section === "dashboard" && (
            <>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">
                  Good{" "}
                  {hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"},{" "}
                  {actor.name.split(" ")[0]}!
                </h1>
                <p className="mt-1 text-muted">
                  Manage requests, jobs and services for {d.business}.
                </p>
              </div>
              {availability}
              <div className="dashboard-metrics grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                {stats.map(([label, value, Icon, key]) => (
                  <Link key={key} href={"/mechanic/" + key}>
                    <Card className="flex min-h-28 h-full items-center gap-3 p-4 transition-colors hover:border-brand-500">
                      <Icon
                        size={42}
                        className="shrink-0 rounded-xl bg-brand-50 p-2.5 text-brand-700"
                      />
                      <div>
                        <p className="text-sm text-muted">{label}</p>
                        <p
                          className={
                            "text-2xl font-bold"
                          }
                        >
                          {value}
                        </p>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
              <div className="grid items-start gap-5 xl:grid-cols-[2fr_1fr]">
                <Card className="space-y-4 border-brand-200 p-5">
                  <div className="flex justify-between">
                    <h2 className="font-bold">New requests</h2>
                    <Link
                      className="text-sm font-semibold text-brand-700"
                      href="/mechanic/requests"
                    >
                      View all
                    </Link>
                  </div>
                  <Jobs rows={requests.slice(0, 3)} online={p.online} />
                </Card>
                <Card className="p-5">
                  <h2 className="mb-3 font-bold">Business details</h2>
                  {[
                    ["My services", offers.length + " listed", "services"],
                    [
                      "Service area",
                      coverage(d),
                      "area",
                    ],
                    ["Verification", state, "verification"],
                  ].map(([label, value, key]) => (
                    <Link
                      key={key}
                      className="flex items-center justify-between border-t border-line py-3 text-sm"
                      href={"/mechanic/" + key}
                    >
                      <span>
                        {label}
                        <span className="block text-muted">{value}</span>
                      </span>
                      <ArrowUpRight size={17} />
                    </Link>
                  ))}
                </Card>
              </div>
            </>
          )}
          {section === "availability" && availability}
          {["requests", "active", "completed"].includes(section) && (
            <>
              <h1 className="text-2xl font-bold">{section==="requests"?"New requests":section==="active"?"Active jobs":"Completed jobs"}</h1>
              {section==="completed" && <p className="text-muted">Review finished repairs, customer messages and cash confirmations.</p>}
              {section === "requests" && !p.online && availability}
              <form className="flex items-center gap-3">
                <input
                  type="search"
                  className="field min-w-0"
                  name="q"
                  aria-label="Search jobs"
                  placeholder="Search jobs"
                  defaultValue={q}
                />
                <button className="p-3 font-semibold text-brand-700">
                  Search
                </button>
              </form>
              <Jobs
                empty={q?"No jobs match your search. Try another name or reference.":section==="requests"?"No new requests right now.":section==="active"?"No active jobs. Accepted requests appear here.":"No completed jobs yet."}
                rows={queue.filter(({ job, name }) =>
                  [name, job.id, job.service, job.registration]
                    .join(" ")
                    .toLowerCase()
                    .includes(String(q || "").toLowerCase()),
                )}
                online={p.online}
              />
              {section === "active" && queue[0] && (
                <Card className="space-y-3 p-5">
                  <div>
                    <h2 className="font-bold">Live job location</h2>
                    <p className="text-sm text-muted">Tracking the selected active job. Open its details to review the full timeline.</p>
                  </div>
                  <LiveTracking bookingId={queue[0].job.id}/>
                  <Link className="font-semibold text-brand-700" href={`/mechanic/bookings/${queue[0].job.id}`}>Open job details →</Link>
                </Card>
              )}
            </>
          )}
          {["services", "area"].includes(section) && (
            <Business
              key={p.revision}
              section={section}
              p={p}
              offers={offers}
            />
          )}
          {["earnings", "transactions"].includes(section) && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {[ 
                  "Total earnings",
                  "Pending cash confirmations",
                  "Completed transactions",
                  "Commission deductions",
                ].map((label) => (
                  <Card className={label.startsWith("Pending")?"border-amber-200 bg-amber-50 p-5":"p-5"} key={label}>
                    {label}
                    <p className="text-xl font-bold">{label === "Total earnings" ? money(finances.totals.net) : label === "Commission deductions" ? money(finances.totals.fee) : label === "Completed transactions" ? finances.totals.total : money(due)+" · "+cash.length+" pending"}</p>
                    {label.startsWith("Pending") && <Link className="font-semibold text-brand-700" href="/mechanic/completed">Review pending jobs →</Link>}
                  </Card>
                ))}
              </div>
              <Card className="p-5">
                <h2 className="font-bold">Transaction history</h2><p className="text-sm text-muted">Latest 100 paid jobs · Totals include all transactions</p>
                {finances.rows.length ? finances.rows.map(({earning,service,customer}) => <article key={earning.id} className="mt-3 flex flex-wrap justify-between gap-3 border-t border-line pt-3">
                  <div><Link className="font-semibold text-brand-700" href={"/mechanic/bookings/"+earning.booking}>{service} · Ref {earning.booking.slice(0,8)}</Link>
                  <p className="text-sm">{customer} · {date(earning.created)}</p>
                  <p className="text-sm text-muted">Gross {money(earning.gross)} · Fee {money(earning.platformFee)}</p></div>
                  <strong>Net {money(earning.net)}</strong></article>) : <p className="mt-3 text-sm text-muted">No completed payments yet.</p>}
              </Card>
            </>
          )}
          {section === "reviews" && (
            <Card className="space-y-3 p-6">
              {feedback.length ? (
                <>
                  <h2 className="text-xl font-bold">
                    {(
                      feedback.reduce((n, r) => n + r.rating, 0) /
                      feedback.length
                    ).toFixed(1)}{" "}
                    / 5 · {feedback.length} {feedback.length===1?"review":"reviews"}
                  </h2>
                  {[5, 4, 3, 2, 1].map((i) => (
                    <p key={i}>
                      {i} stars ·{" "}
                      {feedback.filter((r) => r.rating === i).length}
                    </p>
                  ))}
                  {feedback.map((r) => (
                    <p className="border-t border-line py-3" key={r.booking}>
                      {r.rating} ★ · {r.comment}
                    </p>
                  ))}
                </>
              ) : (
                "No reviews yet. Feedback appears after a paid service."
              )}
            </Card>
          )}
          {section === "profile" && (
            <Card className="max-w-2xl space-y-4 p-6">
              <LanguageSetting initial={p.preferredLanguage} enabled={enabled()}/>
              {p.files.photo && (
                <Image
                  unoptimized
                  src={p.files.photo}
                  alt="Profile"
                  width={80}
                  height={80}
                  className="rounded-full"
                />
              )}
              {!p.files.photo && <span className="grid size-14 place-items-center rounded-full bg-brand-50 text-xl font-bold text-brand-700">{actor.name[0]}</span>}
                <h1 className="text-xl font-bold">{actor.name}</h1>
                <h2 className="font-semibold">Business information</h2>
                <p className="text-sm text-muted">Verified identity and workshop details are read-only. Contact support to request changes.</p>
              <p>
                {[actor.email,actor.mobile].filter(Boolean).join(" · ")}
              </p>
              <p>
                {[d.business,d.type,d.detail].filter(Boolean).join(" · ")}
              </p>
              <p>
                {d.years} years · {d.specialization}
              </p>
              <p>
                {d.services} · {d.vehicles}
              </p>
              <p>
                {coverage(d)}
              </p>
              {approved && (
                <nav className="flex flex-wrap gap-4 font-semibold text-brand-700">
                    <Link href="/mechanic/services">Services</Link>
                    <Link href="/mechanic/area">Service area</Link>
                    <Link href="/mechanic/verification">Verification</Link>
                  </nav>)}
                {approved && (<Action mechanic action="bio" label="Save profile" to="profile">
                  {revision}
                  <label>
                    Profile photo or logo (PNG or JPEG, up to 1 MB)
                  <input type="file" accept="image/jpeg,image/png" name="photo" className="field"/>
                </label>
                <label>
                  Public introduction
                    <textarea
                      name="bio"
                      className="field"
                      defaultValue={d.bio}
                      maxLength={400}
                    />
                  </label>
                </Action>
              )}
            </Card>
          )}
          {section === "settings" && (
            <Card className="grid gap-5 p-6 font-semibold text-brand-700">
              <Link href="/mechanic/profile">Profile settings</Link>
              <Link href="/mechanic/availability">Availability settings</Link>
              <Link href="/forgot-password">Reset password</Link>
            </Card>
          )}
          {section === "help" && (
            <Card className="space-y-4 p-6">
              <h2 className="font-bold">Receiving requests</h2>
              <p>
                After approval, list a service and go online. Open New Requests
                to check for work.
              </p>
              <h2 className="font-bold">How do I start repairs?</h2>
              <p>
                Confirm arrival, inspect the vehicle and submit an estimate.
                Wait for customer approval before starting work.
              </p>
              <Link className="text-brand-700" href="/mechanic/verification">
                Check verification status
              </Link>
            </Card>
          )}
        </>
      )}
    </Shell>
  );
}
