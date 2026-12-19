import { Chart } from "@/components/admin/Chart";
import Link from "next/link";
import { Suspense } from "react";
import Loading from "@/components/PortalLoading";
import { notFound } from "next/navigation";
import {
  Users,
  Wrench,
  CalendarDays,
  ClipboardCheck,
  ShieldCheck,
  Clock,
  ArrowUpRight,
} from "lucide-react";
import { requirePage } from "@/server/access";
import {
  list,
  stats,
  analytics,
  monthlyBookings,
  panel,
  columns,
  type Query,
  type Row,
} from "@/server/admin";
import { AdminShell } from "@/components/admin/Shell";
import { Table, Directory } from "@/components/admin/Table";
import { Detail, Service } from "@/components/admin/Detail";
import { Card } from "@/components/ui/card";
function Unavailable(){
  return <p role="status" className="feedback feedback-warning m-4">Unable to load this section. Refresh to retry.</p>;
}
async function Dashboard({ s }: { s: Row|null }) {
  const [pending, latest] = await Promise.all([
    panel("applications",()=>list("applications", { status: "PENDING_VERIFICATION" }, 4)),
    panel("recent bookings",()=>list("bookings", {}, 4)),
  ]);
  const [activity, trends] = await Promise.all([
    panel("activity",()=>list("audit", {}, 5)),
    monthlyBookings(),
  ]);
  const metrics = [
    ["Customers", "customers", Users, "customers"],
    ["Mechanics", "mechanics", Wrench, "mechanics"],
    [
      "Pending applications",
      "pending",
      ShieldCheck,
      "applications?status=PENDING_VERIFICATION",
    ],
    ["Total bookings", "bookings", CalendarDays, "bookings"],
    ["Active bookings", "active", Clock, "bookings?status=Active"],
    [
      "Completed bookings",
      "completed",
      ClipboardCheck,
      "bookings?status=Completed",
    ],
  ] as const;
  return (
    <>
      <div>
        <h2 className="text-2xl font-bold tracking-tight">
          Marketplace overview
        </h2>
        <p className="mt-1 text-muted">
          Monitor service activity and review outstanding cases.
        </p>
      </div>
      {!s && <Unavailable/>}
      <div className="dashboard-metrics grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        {metrics.map(([label, key, Icon, url]) => (
          <Link key={key} href={"/admin/" + url}>
            <Card className="flex min-h-28 h-full items-center gap-4 p-5 transition-colors hover:border-brand-500">
              <Icon
                size={46}
                className="shrink-0 rounded-xl bg-brand-50 p-3 text-brand-700"
              />
              <div>
                <p className="text-muted">{label}</p>
                <p className="text-2xl font-bold">{s?.[key] ?? "—"}</p>
              </div>
              <ArrowUpRight className="ml-auto text-muted" size={16} />
            </Card>
          </Link>
        ))}
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <Card className="min-w-0">
          <div className="flex flex-wrap justify-between gap-2 p-5">
            <h2 className="text-base font-bold">Pending applications</h2>
            <Link
              className="font-semibold text-brand-700"
              href="/admin/applications"
            >
              View applications
            </Link>
          </div>
          {pending ? <Table
            items={pending.slice(0, 4)}
            section="applications"
            keys={["name", "business", "submitted"]}
          /> : <Unavailable/>}
        </Card>
        <Card className="scroll-mt-24 overflow-hidden" id="alerts">
          <h2 className="bg-brand-50 p-5 text-base font-bold text-brand-700">
            Operational alerts
          </h2>
          {[
            [
              "Pending verification",
              "pending",
              "applications?status=PENDING_VERIFICATION",
            ],
            ["Open complaints", "complaints", "complaints?status=OPEN"],
            ["Reported reviews", "reported", "reviews?status=REPORTED"],
          ].map(([label, key, href]) => (
            <Link
              key={key}
              className="flex min-h-12 items-center justify-between border-t border-line px-5 py-3 hover:bg-canvas"
              href={"/admin/" + href}
            >
              {label}
              <b className="text-brand-700">{s?.[key] ?? "Unavailable"}</b>
            </Link>
          ))}
        </Card>
      </div>
      <Card><h2 className="px-5 pt-5 font-bold">Bookings by month</h2>
        {!trends?<Unavailable/>:trends.length?<Chart items={trends} title="Bookings by month"/>:<p className="p-5">No bookings yet</p>}</Card>
      <Card>
        <h2 className="p-5 text-base font-bold">Recent bookings</h2>
        {latest ? <Table
          items={latest.slice(0, 4)}
          section="bookings"
          keys={["customer", "mechanic", "service", "created", "status"]}
        /> : <Unavailable/>}
      </Card>
      <Card>
        <h2 className="border-b border-line bg-canvas p-5 text-base font-bold">
          Recent platform activity
        </h2>
        {activity ? <Table
          items={activity.slice(0, 5)}
          keys={["actor", "action", "entity", "created"]}
        /> : <Unavailable/>}
      </Card>
    </>
  );
}
async function Reports({ s,days }: { s: Row|null;days:number }) {
  const sets = await analytics(days);
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <form className="flex flex-wrap items-end gap-3 xl:col-span-2">
        <label>Date range<select name="days" className="field" defaultValue={days}>
          <option value="0">All time</option>
          {[30,90,365].map(n=><option key={n} value={n}>Last {n} days</option>)}
        </select></label>
        <button className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white">Apply</button>
        <p className="text-sm text-muted">Monthly charts show up to 12 months. Coverage reflects current approvals.</p>
      </form>
      {["completed", "cancelled"].map((key, i) => (
        <Card className="space-y-3 p-5" key={key}>
          <h2 className="font-bold">
            {i ? "Cancellation" : "Completion"} rate
          </h2>
          {!s ? <Unavailable/> : Number(s.bookings) ? (
            <>
              <p className="text-2xl font-bold">
                {((100 * Number(s[key])) / Number(s.bookings)).toFixed(1)}%
              </p>
              <progress
                max={Number(s.bookings)}
                value={Number(s[key])}
                aria-label={i?"Cancellation rate":"Completion rate"} className={i?"w-full accent-red-600":"w-full accent-brand-600"}
              />
            </>
          ) : (
            "No bookings yet"
          )}
        </Card>
      ))}
      {sets.map((items, i) => (
        <Card key={i} className="min-w-0 overflow-hidden">
          <h2 className="border-b border-line bg-canvas p-5 font-bold">
            {
              [
                "Registrations by month",
                "Bookings by month",
                "Popular services",
                "Approved mechanic coverage",
              ][i]
            }
          </h2>
          {items ? <><Chart items={items} title={["Registrations by month","Bookings by month","Popular services","Approved mechanic coverage"][i]}/><Table items={items} /></> : <Unavailable/>}
        </Card>
      ))}
    </div>
  );
}
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Query>;
}) {
  const { section } = await params,
    q = await searchParams;
  if (
    !Object.hasOwn(columns, section) &&
    !["dashboard", "settings", "reports"].includes(section)
  )
    notFound();
  const actor = await requirePage("/admin/" + section, q, "ADMIN");
  return (
    <Suspense fallback={<Loading />}>
      <Content {...{ actor, section, q }} />
    </Suspense>
  );
}

async function Content({ actor, section, q }: {
  actor: Awaited<ReturnType<typeof requirePage>>;
  section: string;
  q: Query;
}) {
  const days=section==="reports" && ["30","90","365"].includes(q.days)?Number(q.days):0;
  const s = await panel("summary",()=>stats(days));
  return (
    <AdminShell
      section={section}
      name={actor.name}
      count={s ? Number(s.pending) + Number(s.complaints) + Number(s.reported) : null}
    >
      {q.saved === "1" && (
        <p
          role="status"
          className="rounded-xl bg-brand-50 p-4 font-semibold text-brand-700"
        >
          Changes saved and recorded
        </p>
      )}
      {section === "dashboard" ? (
        <Dashboard s={s} />
      ) : section === "reports" ? (
        <Reports s={s} days={days}/>
      ) : section === "settings" ? (
        <Card className="space-y-3 p-6">
          <h2 className="text-lg font-bold">{actor.name}</h2>
          <p>{actor.email} · Administrator</p>
          <Link href="/forgot-password" className="text-brand-700">
            Reset password
          </Link>
          <p>Access is managed through the administrator bootstrap process.</p>
        </Card>
      ) : q.id ? (
        <Detail section={section} id={String(q.id)} />
      ) : (
        <>
          {section === "services" && (
            <Card className="p-5">
              <details>
                <summary className="font-semibold text-brand-700">
                  Create service category
                </summary>
                <div className="mt-4 max-w-xl">
                  <Service />
                </div>
              </details>
            </Card>
          )}
          {section === "complaints" && (
            <p>
              Open a complaint from a{" "}
              <Link href="/admin/bookings" className="font-bold text-brand-700">
                booking record
              </Link>
              .
            </p>
          )}
          <Directory section={section} q={q} />
        </>
      )}
    </AdminShell>
  );
}
