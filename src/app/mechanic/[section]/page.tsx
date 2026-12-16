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
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db";
import { profiles } from "@/db/schema";
import { requirePage } from "@/server/access";
import { catalog, workload } from "@/server/work";
import { Shell } from "@/components/customer/Shell";
import { Action } from "@/components/customer/Action";
import { Card } from "@/components/ui/card";
import { Jobs } from "@/components/mechanic/Jobs";
import { Business } from "@/components/mechanic/Business";
import { mechanicFinancials } from "@/server/payments";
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
  const finances = approved && ["earnings","transactions"].includes(section)
    ? await mechanicFinancials(actor.id) : {rows:[],totals:{gross:0,fee:0,net:0}};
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
    ["Total earnings", "Unavailable", Wallet, "earnings"],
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
    >
      {saved && (
        <p role="status" className="rounded-xl bg-brand-50 p-3 text-brand-700">
          Changes saved
        </p>
      )}
      {(restricted || section === "verification") && (
        <Card className="space-y-4 p-6">
          <h1 className="text-xl font-bold">Verification status</h1>
          <p className="font-semibold">{state}</p>
          <p>{p.note || "Your application is awaiting review."}</p>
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
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
                            typeof value === "string"
                              ? "font-semibold"
                              : "text-2xl font-bold"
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
              {section === "requests" && !p.online && availability}
              <form className="flex items-center gap-3">
                <input
                  type="search"
                  className="field min-w-0"
                  name="q"
                  aria-label="Search jobs"
                  placeholder="Customer, service or reference"
                  defaultValue={q}
                />
                <button className="p-3 font-semibold text-brand-700">
                  Search
                </button>
              </form>
              <Jobs
                rows={queue.filter(({ job, name }) =>
                  [name, job.id, job.service, job.registration]
                    .join(" ")
                    .toLowerCase()
                    .includes(String(q || "").toLowerCase()),
                )}
                online={p.online}
              />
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
                  "Pending settlements",
                  "Completed transactions",
                  "Commission deductions",
                ].map((label) => (
                  <Card className="p-5" key={label}>
                    {label}
                    <p className="text-xl font-bold">{label === "Total earnings" ? `₹${finances.totals.net}` : label === "Commission deductions" ? `₹${finances.totals.fee}` : label === "Completed transactions" ? finances.rows.length : "Settled after payment"}</p>
                  </Card>
                ))}
              </div>
              <Card className="p-5">
                <h2 className="font-bold">Transaction history</h2>Payment
                {finances.rows.length ? finances.rows.map(({earning,service}) => <p key={earning.id} className="mt-3 flex justify-between border-t border-line pt-3"><span>{service}<small className="block text-muted">Gross ₹{earning.gross} · Fee ₹{earning.platformFee}</small></span><strong>₹{earning.net}</strong></p>) : <p className="mt-3 text-sm text-muted">No completed payments yet.</p>}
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
                    / 5 · {feedback.length} reviews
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
              <h1 className="text-xl font-bold">{actor.name}</h1>
              <p>
                {actor.email} · {actor.mobile}
              </p>
              <p>
                {d.business} · {d.type} · {d.detail}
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
                <Action mechanic action="bio" label="Save profile" to="profile">
                  {revision}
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
