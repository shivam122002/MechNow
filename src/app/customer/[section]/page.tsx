import Link from "next/link";
import { bookingLabel } from "@/lib/booking-label";
import { cancellable } from "@/server/booking";
import { Suspense } from "react";
import Loading from "@/components/PortalLoading";
import { requirePage } from "@/server/access";
import { notFound, redirect } from "next/navigation";
import { customer, overview, type Query } from "@/server/customer";
import { Shell } from "@/components/customer/Shell";
import { Action } from "@/components/customer/Action";
import { Discovery } from "@/components/customer/Discovery";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import {
  Car,
  CalendarDays,
  ClipboardCheck,
  Clock,
  MapPinned,
  ArrowRight,
  CarFront,
  Bike,
  Plus,
  Truck,
  Calendar,
  Search,
} from "lucide-react";
import { categories } from "@/lib/catalog";
import { FAQS } from "@/constants/faq";
import { Icon } from "@/components/layout/Icon";
import { FaqList } from "@/components/public/FaqList";

const titles: Record<string, string> = {
  dashboard: "Dashboard",
  vehicles: "My Vehicles",
  bookings: "My Bookings",
  history: "Service History",
  reviews: "My Reviews",
  notifications: "Notifications",
  profile: "Profile Settings",
  help: "Help & Support",
  find: "Find a Mechanic",
};
const feedback: Record<string, string> = {
  add: "Vehicle added",
  edit: "Vehicle updated",
  remove: "Vehicle removed",
  profile: "Profile updated",
  book: "Booking request saved",
  approve: "Estimate approved",
  rejectEstimate: "Revision requested",
  cancel: "Request cancelled",
  review: "Review submitted",
};
type Data = Awaited<ReturnType<typeof overview>>;
function Garage({ garage, q }: { garage: Data["garage"]; q: Query }) {
  const car = garage.find((v) => v.id === q.edit);
  if (q.edit && !car) notFound();
  if (q.add || car)
    return (
      <Card className="max-w-xl p-6">
        <h2 className="mb-4 text-lg font-bold">
          {car ? "Edit vehicle" : "Add vehicle"}
        </h2>
        <Action
          key={car?.id}
          to="vehicles"
          label="Save vehicle"
          action={car ? "edit" : "add"}
          id={car?.id}
        >
          <label>
            Vehicle type
            <select
              className="field"
              name="type"
              defaultValue={car?.type || ""}
              required
            >
              <option value="">Choose type</option>
              {categories.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Make
            <input
              className="field"
              name="make"
              defaultValue={car?.make || ""}
              required
              maxLength={100}
            />
          </label>
          <label>
            Model
            <input
              className="field"
              name="model"
              defaultValue={car?.model}
              required
              maxLength={100}
            />
          </label>
          <label>
            Registration number
            <input
              className="field uppercase"
              name="registration"
              defaultValue={car?.registration}
              required
              minLength={4}
              maxLength={18}
            />
          </label>
        </Action>
        <LinkButton variant="ghost" className="mt-2" href="/customer/vehicles">
          Cancel
        </LinkButton>
      </Card>
    );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-bold">My Garage</h2>
        <LinkButton href="?add=1">
          <Plus size={18} />
          {garage.length ? "Add vehicle" : "Add Your First Vehicle"}
        </LinkButton>
      </div>
      {!garage.length && (
        <Empty
          text="Your garage is empty"
          hint="Save your vehicle to match it with the right mechanic."
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {garage.map((v) => {
          const Vehicle =
            v.type === "Truck"
              ? Truck
              : v.type === "Car" || !v.type
                ? CarFront
                : Bike;
          return (
            <Card className="min-w-0 space-y-4 p-5" key={v.id}>
              <Vehicle
                size={48}
                className="rounded-xl bg-brand-50 p-2 text-brand-600"
              />
              <h3 className="text-lg font-bold">
                {[v.make, v.model].filter(Boolean).join(" ")}
              </h3>
              <span className="inline-block rounded-lg border border-line bg-canvas px-3 py-1 font-mono">
                {v.registration}
              </span>
              <details>
                <summary className="py-2 text-sm font-semibold text-brand-700">
                  Vehicle details
                </summary>
                <p>
                  {v.type || "Edit to add vehicle type"} · {v.make} {v.model}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <LinkButton variant="outline" href={"?edit=" + v.id}>
                    Edit
                  </LinkButton>
                  <Action
                    action="remove"
                    id={v.id}
                    to="vehicles"
                    label="Remove"
                  />
                </div>
              </details>
            </Card>
          );
        })}
      </div>
    </>
  );
}
function Empty({ text, hint }: { text: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-line bg-white px-4 py-8 text-center">
      <Calendar className="mx-auto mb-3 text-brand-600" />
      <h3 className="font-semibold">{text}</h3>
      <p className="mt-1 text-sm text-muted">{hint}</p>
    </div>
  );
}
function Jobs({ items }: { items: Data["jobs"] }) {
  if (!items.length)
    return (
      <Empty
        text="No bookings here yet"
        hint="Your service requests will appear here."
      />
    );
  return (
    <div className="space-y-3">
      {items.map(({ job, review, notes }) => (
        <Card key={job.id} className="overflow-hidden p-0">
          <details>
            <summary className="flex list-none flex-wrap items-center justify-between gap-4 p-5">
              <span>
                <strong className="block text-base">{job.service}</strong>
                <span className="block text-sm text-muted">
                  {bookingLabel(job.business, job.created.toLocaleDateString("en-IN"))}
                </span>
              </span>
              <span className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700">
                {job.status.replaceAll("_", " ")}
              </span>
            </summary>
            <div className="space-y-3 border-t border-line bg-canvas p-5 text-sm">
              <p>Reference {job.id}</p>
              <p>
                {bookingLabel(job.vehicleLabel, job.registration, job.address) || "Vehicle and location unavailable"}
              </p>
              <p>{job.problem}</p>
              {job.estimate && (
                <p>
                  {job.status === "ARRIVED" && notes.round > 0 && "Rejected estimate · "}
                  {job.scope} · ₹{job.estimate}
                </p>
              )}
              {job.status === "ARRIVED" && notes.round > 0 && (
                <p className="rounded-xl bg-brand-50 p-3">Awaiting revision · {notes.latest}</p>
              )}
              {job.status === "ESTIMATE_PENDING" && job.estimate && (
                <>
                  <Action action="approve" label="Approve estimate" id={job.id} to="bookings">
                    <input type="hidden" name="status" value={job.status} />
                    <input type="hidden" name="round" value={notes.round} />
                  </Action>
                  <details>
                    <summary className="cursor-pointer py-2 font-semibold">Reject estimate</summary>
                    <Action action="rejectEstimate" label="Request revision" id={job.id} to="bookings">
                      <input type="hidden" name="status" value={job.status} />
                      <input type="hidden" name="round" value={notes.round} />
                      <label>Reason for rejection<textarea className="field" name="reason" maxLength={500} required /></label>
                    </Action>
                  </details>
                </>
              )}
              {cancellable.includes(job.status) && (
                <details>
                  <summary className="cursor-pointer py-2 font-semibold text-red-700">Cancel booking</summary>
                  <Action action="cancel" id={job.id} label="Cancel request" to="bookings">
                    <input type="hidden" name="status" value={job.status} />
                    <input type="hidden" name="round" value={notes.round} />
                    <label>Cancellation reason<textarea className="field" name="reason" maxLength={500} required /></label>
                  </Action>
                </details>
              )}
              {job.status === "PAYMENT_COMPLETED" && !review && (
                <Action
                  action="review"
                  label="Post review"
                  id={job.id}
                  to="reviews"
                >
                  <label>
                    Rating
                    <input
                      className="field"
                      name="rating"
                      type="number"
                      min={1}
                      max={5}
                      required
                    />
                  </label>
                  <label>
                    Comment
                    <input
                      name="comment"
                      className="field"
                      maxLength={100}
                      required
                    />
                  </label>
                </Action>
              )}
            </div>
          </details>
          {review && (
            <p className="mt-3">
              {review.rating}/5 · {review.comment}
            </p>
          )}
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
  const { section } = await params;
  if (!Object.hasOwn(titles, section)) notFound();
  const q = await searchParams;
  const actor = await requirePage("/customer/" + section, q, "CUSTOMER");
  const me = await customer(actor);
  if (!me) redirect("/portal/customer");
  const { profile } = me;
  return (
    <Suspense fallback={<Loading />}>
      <Content {...{ actor, profile, section, q }} />
    </Suspense>
  );
}

async function Content({ actor, profile, section, q }: {
  actor: Awaited<ReturnType<typeof requirePage>>;
  section: string;
  profile: NonNullable<Awaited<ReturnType<typeof customer>>>["profile"]; q: Query;
}) {
  const data = await overview(actor.id);
  const { garage, jobs, history, active, pending } = data;
  const metrics = [
    ["Registered vehicles", garage.length, Car, "vehicles"],
    ["Active bookings", active.length, CalendarDays, "bookings"],
    ["Completed services", history.length, ClipboardCheck, "history"],
    ["Pending actions", pending.length, Clock, "notifications"],
  ] as const;
  return (
    <Shell
      section={section}
      name={actor.name}
      area={profile.data.location}
      photo={profile.files.photo}
    >
      {feedback[q.saved] && Object.hasOwn(feedback, q.saved) && (
        <p role="status" className="rounded-xl bg-brand-50 p-3 text-brand-700">
          {feedback[q.saved]}
        </p>
      )}
      <h1 className="text-2xl font-bold tracking-tight">{titles[section]}</h1>
      {section === "dashboard" && (
        <>
          <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-ink p-6 text-white sm:p-8">
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm text-brand-200">
                <MapPinned size={19} />
                Roadside assistance
              </p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Need help with your vehicle?
              </h2>
              <p className="mt-2 text-sm text-white/80">
                Search verified mechanics by service and location.
              </p>
            </div>
            <LinkButton href="/customer/find" size="lg">
              <Search size={18} />
              Find a Mechanic
            </LinkButton>
          </section>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map(([title, value, I, key]) => (
              <Link key={key} href={"/customer/" + key}>
                <Card className="flex min-h-28 items-center gap-4 p-5 transition-colors hover:border-brand-500">
                  <I
                    size={44}
                    className="shrink-0 rounded-xl bg-brand-50 p-2.5 text-brand-600"
                  />
                  <div>
                    <strong className="text-2xl">{value}</strong>
                    <p className="text-sm text-muted">{title}</p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
          <section>
            <h2 className="mb-3 text-lg font-semibold">Quick services</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {[
                ["Battery Problems", "battery-charging"],
                ["Tyre Puncture", "circle-dot"],
                ["Engine Repair", "cog"],
                ["Oil Change", "droplets"],
                ["Towing", "truck"],
                ["General Repair", "wrench"],
              ].map(([title, icon]) => (
                <Link
                  className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white p-4 text-center text-sm font-medium hover:border-brand-600"
                  href={"/customer/find?service=" + encodeURIComponent(title)}
                  key={title}
                >
                  <span className="rounded-xl bg-brand-50 p-3 text-brand-700">
                    <Icon name={icon} />
                  </span>
                  {title}
                </Link>
              ))}
            </div>
          </section>
          <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
            <section>
              <div className="mb-3 flex justify-between">
                <h2 className="text-lg font-bold">Recent bookings</h2>
                <Link href="/customer/bookings" className="text-brand-700">
                  View all
                </Link>
              </div>
              <Jobs items={jobs.slice(0, 3)} />
            </section>
            <section>
              <h2 className="mb-3 text-lg font-bold">My Garage</h2>
              <Card className="space-y-3 p-5">
                {garage.slice(0, 3).map((v) => (
                  <p key={v.id}>
                    {v.make} {v.model} · {v.registration}
                  </p>
                ))}
                {!garage.length && (
                  <p className="text-sm text-muted">
                    Save your vehicle for faster requests.
                  </p>
                )}
                <LinkButton variant="soft" href="/customer/vehicles">
                  Manage vehicles <ArrowRight size={16} />
                </LinkButton>
              </Card>
            </section>
          </div>
        </>
      )}
      {section === "vehicles" && <Garage garage={garage} q={q} />}
      {section === "find" && (
        <Discovery garage={garage} q={q} address={profile.data.address} />
      )}
      {section === "bookings" && (
        <>
          <LinkButton href="/customer/find">New request</LinkButton>
          <Jobs items={jobs} />
        </>
      )}
      {section === "history" && <Jobs items={history} />}
      {section === "reviews" &&
        (jobs.some((x) => x.review) ? (
          <Jobs items={jobs.filter((x) => x.review)} />
        ) : (
          <Empty
            text="No reviews yet"
            hint="Review paid services from My Bookings."
          />
        ))}
      {section === "notifications" &&
        (pending.length ? (
          <Jobs items={pending} />
        ) : (
          <Empty
            text="You’re all caught up"
            hint="Bookings needing your attention will appear here."
          />
        ))}
      {section === "profile" && (
        <Card className="max-w-lg space-y-4 p-6">
          <h2 className="font-bold">{actor.name}</h2>
          <p>
            {actor.email} · {actor.mobile}
          </p>
          <Action action="profile" to="profile" label="Save changes">
            <label>
              Default address
              <input
                name="address"
                className="field"
                required
                defaultValue={profile.data.address}
              />
            </label>
            <label>
              Area or city
              <input
                name="location"
                className="field"
                required
                defaultValue={profile.data.location}
              />
            </label>
          </Action>
        </Card>
      )}
      {section === "help" && <FaqList items={FAQS} />}
    </Shell>
  );
}
