import { searchFilters } from "@/server/queries";
import { current } from "@/server/profile";
import { publicMechanics, bookingPath } from "@/server/public-mechanics";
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
  const [services, matches, viewer] = await Promise.all([
    names(), parsed.success ? publicMechanics({area,service}) : [], current(),
  ]);
  return (
    <>
      <SiteHeader signedIn={!!viewer} />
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
              return (
                <article
                  className="rounded-2xl border border-line bg-white p-5 shadow-card"
                  key={r.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 break-words">
                      <h2 className="text-xl font-bold">
                        {r.name || "Verified mechanic"}
                      </h2>
                      <p className="mt-1 text-sm text-muted">
                        Verified{r.radius ? " · " + r.radius + " km coverage" : ""}
                      </p>
                    </div>
                    <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                      Online
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {r.offers.map(({name:skill}) => (
                      <span
                        className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs text-brand-700"
                        key={skill}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-4 text-sm text-muted">
                    <span>{r.average ? r.average.toFixed(1) + " / 5 · " + r.reviewCount + " reviews" : "No ratings yet"}</span>
                    {r.startingPrice && <span>From ₹{r.startingPrice}</span>}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <LinkButton href={"/mechanics/" + encodeURIComponent(r.id)} variant="outline" className="flex-1">
                      View Profile
                    </LinkButton>
                    <LinkButton
                      href={bookingPath(r.id)}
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
