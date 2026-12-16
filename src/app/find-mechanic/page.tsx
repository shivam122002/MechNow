import { within } from "@/lib/distance";
import { getDatabase } from "@/db";
import { profiles, user } from "@/db/schema";
import { eligible } from "@/server/profile";
import { eq, sql } from "drizzle-orm";
import { HeroSearch } from "@/components/customer/HeroSearch";
import { names } from "@/server/categories";
import { SiteHeader, SiteFooter } from "@/components/layout/SiteHeader";
export default async function Find({
  searchParams,
}: {
  searchParams: Promise<{ location?: string; service?: string }>;
}) {
  const query = await searchParams;
  const area = String(query.location || "").trim(),
    service = String(query.service || "");
  const services = await names();
  const results = await getDatabase()
    .select({
      coordinates: sql<string>`${profiles.data}->>'point'`,
      radius: sql<string>`${profiles.data}->>'radius'`,
      name: sql<string>`${profiles.data}->>'business'`,
      area: sql<string>`${profiles.data}->>'location'`,
      skills: sql<string>`${profiles.data}->>'services'`,
    })
    .from(profiles)
    .innerJoin(user, eq(user.id, profiles.id))
    .where(eligible);
  const matches = results
    .map((r) => ({
      ...r,
      skills: r.skills
        .split(", ")
        .filter((s) => services.includes(s))
        .join(", "),
    }))
    .filter((r) => r.skills)
    .filter(
      (r) =>
        within(area, r.area, r.coordinates, Number(r.radius)) &&
        (!service || r.skills.split(", ").includes(service)),
    );
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-10">
        <h1 className="text-3xl font-bold">Find a mechanic near you</h1>
        <HeroSearch
          categories={services.map((name) => ({ name, id: name }))}
          area={area}
          service={service}
        />
        <p>
          {service} {area}
        </p>
        {matches.length === 0 && (
          <p role="status">
            No verified mechanics match this search. Try another area or
            service.
          </p>
        )}
        {matches.map((r, i) => (
          <article className="panel" key={i}>
            <h2 className="text-xl font-bold">{r.name}</h2>
            <p>{r.area} · Verified · Online</p>
            <p>{r.skills}</p>
          </article>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
