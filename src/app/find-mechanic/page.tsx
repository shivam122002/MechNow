import { and, eq, gt, sql } from "drizzle-orm";
import { batches, batchSize, searchFilters } from "@/server/queries";
import { getDatabase } from "@/db";
import { bookings, profiles, reviews, user } from "@/db/schema";
import { eligible } from "@/server/profile";
import { within } from "@/lib/distance";
import { HeroSearch } from "@/components/customer/HeroSearch";
import { LinkButton } from "@/components/ui/button";
import { names } from "@/server/categories";
import { SiteHeader, SiteFooter } from "@/components/layout/SiteHeader";

export default async function Find({
  searchParams,
}: {
  searchParams: Promise<{ location?: string; service?: string }>;
}) {
  const parsed = searchFilters.safeParse(await searchParams);
  const query = parsed.success ? parsed.data : {};
  const area = String(query.location || "").trim();
  const service = String(query.service || "");
  const services = await names();
  const results = await batches(after => getDatabase()
    .select({
      id: profiles.id,
      coordinates: sql<string>`${profiles.data}->>'point'`,
      radius: sql<string>`${profiles.data}->>'radius'`,
      name: sql<string>`${profiles.data}->>'business'`,
      area: sql<string>`${profiles.data}->>'location'`,
      skills: sql<string>`${profiles.data}->>'services'`,
      specialization: sql<string>`${profiles.data}->>'specialization'`,
      years: sql<string>`${profiles.data}->>'years'`,
      offers: profiles.offers,
    })
    .from(profiles)
    .innerJoin(user, eq(user.id, profiles.id))
    .where(and(eligible, after ? gt(profiles.id,after) : undefined))
    .orderBy(profiles.id).limit(batchSize), row => row.id);
  const feedback = await batches(after => getDatabase()
    .select({ mechanic: bookings.mechanic, total: sql<number>`count(*)`.mapWith(Number),
      average: sql<number>`avg(${reviews.rating})`.mapWith(Number) })
    .from(reviews)
    .innerJoin(bookings, eq(bookings.id, reviews.booking))
    .where(and(eq(bookings.status, "PAYMENT_COMPLETED"), eq(reviews.moderation, "VISIBLE"),
      after ? gt(bookings.mechanic,after) : undefined))
    .groupBy(bookings.mechanic).orderBy(bookings.mechanic).limit(batchSize), row => row.mechanic);
  const byMechanic = new Map(feedback.map(row => [row.mechanic, row]));
  const matches = results
    .map((r) => ({
      ...r,
      skills: (r.skills || "")
        .split(", ")
        .filter((item) => services.includes(item))
        .join(", "),
    }))
    .filter((r) => parsed.success && r.skills)
    .filter(
      (r) =>
        within(area, r.area, r.coordinates, Number(r.radius)) &&
        (!service || r.skills.split(", ").includes(service)),
    );
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl space-y-8 px-4 py-10">
        <div>
          <h1 className="text-3xl font-bold">Find a mechanic near you</h1>
          <p className="mt-2 text-muted">
            Verified mechanics currently online and ready to receive requests.
          </p>
        </div>
        <HeroSearch
          categories={services.map((name) => ({ name, id: name }))}
          area={area}
          service={service}
        />
        {matches.length === 0 ? (
          <p
            role="status"
            aria-live="polite"
            className="rounded-2xl border border-line bg-white p-6 text-muted"
          >
            No verified mechanics match this search. Try another area or
            service.
          </p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {matches.map((r) => {
              const ratings = byMechanic.get(r.id);
              const average = ratings?.average;
              const offers = r.offers ?? [];
              return (
                <article
                  className="rounded-2xl border border-line bg-white p-5 shadow-card"
                  key={r.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold">
                        {r.name || "Verified mechanic"}
                      </h2>
                      <p className="mt-1 text-sm text-muted">
                        {r.area} · Verified · Online
                      </p>
                    </div>
                    <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                      Online
                    </span>
                  </div>
                  <p className="mt-4 text-sm">
                    {r.specialization || "Roadside assistance"}
                    {r.years ? " · " + r.years + " years experience" : ""}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {r.skills.split(", ").map((skill) => (
                      <span
                        className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs text-brand-700"
                        key={skill}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted">
                    <span>
                      {ratings && average
                        ? average.toFixed(1) +
                          " / 5 · " +
                          ratings.total +
                          " reviews"
                        : "No ratings yet"}
                    </span>
                    {offers.some((offer) => offer.price) && (
                      <span>
                        From ₹
                        {
                          offers
                            .filter((offer) => offer.price)
                            .sort(
                              (a, b) => Number(a.price) - Number(b.price),
                            )[0].price
                        }
                      </span>
                    )}
                    {area && r.coordinates && <span>Distance available</span>}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <details className="flex-1">
                      <summary className="flex min-h-11 items-center justify-center rounded-xl border border-line px-4 py-2 text-center font-semibold text-ink">
                        View Profile
                      </summary>
                      <div className="mt-3 rounded-xl bg-canvas p-4 text-sm">
                        <p>
                          {r.specialization || "Verified roadside mechanic"}
                        </p>
                        <p className="mt-1 text-muted">
                          {offers.length
                            ? offers.map((offer) => offer.name).join(" · ")
                            : r.skills}
                        </p>
                      </div>
                    </details>
                    <LinkButton
                      href={
                        "/login?returnTo=" +
                        encodeURIComponent("/customer/find")
                      }
                      className="flex-1"
                    >
                      Book Now
                    </LinkButton>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
