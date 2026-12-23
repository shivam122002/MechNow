import Link from "next/link";
import {
  BadgeCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPinned,
  MessageCircle,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { HeroSearch } from "@/components/customer/HeroSearch";
import { Icon } from "@/components/layout/Icon";
import { LinkButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FAQS } from "@/constants/faq";
import { FaqList } from "@/components/public/FaqList";

import { SiteHeader, SiteFooter } from "@/components/layout/SiteHeader";

const STEPS = [
  ["Share your location", "Tap once. Or drop a pin on the map if you prefer."],
  [
    "Describe the problem",
    "Pick your vehicle and the issue. Add photos if useful.",
  ],
  ["Get matched", "Choose an available mechanic and wait for acceptance."],
  ["Track & approve", "Watch them arrive, approve the estimate, pay securely."],
];
const WHY: [typeof ShieldCheck, string, string][] = [
  [
    ShieldCheck,
    "Verified mechanics",
    "Identity and qualifications reviewed before anyone can take a job.",
  ],
  [
    Clock,
    "Compare options",
    "Filter by service, vehicle type, distance and rating.",
  ],
  [
    MapPinned,
    "Live tracking",
    "Follow location updates during an active booking when GPS is available.",
  ],
  [
    CreditCard,
    "Transparent pricing",
    "Review the scope and total cost before approving work.",
  ],
  [
    MessageCircle,
    "Chat & call",
    "Talk to your mechanic without sharing your number up front.",
  ],
  [
    BadgeCheck,
    "Honest reviews",
    "Only paid, completed bookings can be reviewed.",
  ],
];
import { StructuredData } from "@/components/public/StructuredData";
import { homeTitle, pageMeta } from "@/lib/seo";

import { activeGuides, localPages } from "@/server/seo";
import { listings } from "@/server/categories";
import { services } from "@/lib/catalog";
export function generateMetadata() {
  return pageMeta("/", homeTitle, "Find roadside help for cars, bikes and scooters. Compare verified mechanics, review repair estimates and follow your booking with MechNow.");
}
export const dynamic = "force-dynamic";
export default async function Home() {
  const [categories, cities, active] = await Promise.all([listings(), localPages(), activeGuides()]);

  const cats = categories.map(({name}) => ({
    name,
    id: name,
    icon:
      [
        "wrench",
        "cog",
        "battery-charging",
        "circle-dot",
        "disc",
        "droplets",
        "settings",
        "siren",
        "truck",
        "zap",
        "thermometer",
        "settings-2",
      ][services.indexOf(name)] || "wrench",
  }));
  return (
    <>
      <SiteHeader />
      <main id="main">
        <StructuredData />
        <section className="bg-linear-to-b from-brand-50 to-canvas border-b border-line">
          <div className="mx-auto max-w-6xl px-4 pb-12 pt-12 text-center sm:pt-20">
            <p className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700 shadow-sm">
              <Wrench className="h-3.5 w-3.5" />
              Roadside help for bikes, scooters & cars
            </p>
            <h1 className="mx-auto max-w-3xl text-balance text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl">
              Roadside help,{" "}
              <span className="text-brand-600">right where you are.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
              Choose your area and the problem with your vehicle to find
              verified mechanics nearby.
            </p>
            <div className="mx-auto mt-8 max-w-3xl text-left">
              <HeroSearch
                categories={cats.map((c) => ({ id: c.id, name: c.name }))}
              />
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <LinkButton href="#svc" variant="soft" size="lg">
                Browse services
              </LinkButton>
              <LinkButton href="/mechanic/register" variant="outline" size="lg">
                Become a Mechanic
              </LinkButton>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14" aria-labelledby="how">
          <h2 id="how" className="text-center text-2xl font-bold">
            How MechNow works
          </h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([t, d], i) => (
              <li key={t}>
                <Card className="h-full p-5">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">
                    {i + 1}
                  </span>
                  <h3 className="mt-3 font-semibold">{t}</h3>
                  <p className="mt-1 text-sm text-muted">{d}</p>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-white py-14" aria-labelledby="svc">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="svc" className="text-center text-2xl font-bold">
              Popular services
            </h2>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {cats.slice(0, 12).map((c) => (
                <Link prefetch={false}
                  key={c.id}
                  href={"/find-mechanic?" + new URLSearchParams({ service: c.id })}
                  className="flex items-center gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-brand-500 hover:bg-brand-50"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                    <Icon name={c.icon} />
                  </span>
                  <span className="text-sm font-semibold">{c.name}</span>
                </Link>
              ))}
            </div>
            <div className="mt-6 text-center">
              <LinkButton href="/find-mechanic" variant="outline">
                Browse verified mechanics
              </LinkButton>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14" aria-labelledby="why">
          <h2 id="why" className="text-center text-2xl font-bold">
            Why choose MechNow
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WHY.map(([I, t, d]) => (
              <Card key={t} className="p-5">
                <I className="h-6 w-6 text-brand-600" />
                <h3 className="mt-3 font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-muted">{d}</p>
              </Card>
            ))}
          </div>
          <ul className="mx-auto mt-8 grid max-w-3xl gap-2 text-sm sm:grid-cols-2">
            {[
              "No account needed to browse mechanics",
              "Works on any phone browser",
              "Multiple vehicles & saved addresses",
              "Cash or online payment",
            ].map((b) => (
              <li key={b} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {b}
              </li>
            ))}
          </ul>
        </section>

        {active.length > 0 && <section className="bg-white py-12">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-2xl font-bold">Plan your repair</h2>
            <Link className="inline-block py-2 font-semibold text-brand-700 underline" href="/services">See all services</Link>
            <p className="mt-2 text-muted">See what to tell a mechanic and what to check in your estimate.</p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {active.map(g => <li key={g.slug}><Link prefetch={false} className="block rounded-xl border border-line p-4 font-semibold text-brand-700 hover:bg-brand-50" href={"/services/" + g.slug}>{g.label}</Link></li>)}
            </ul>
            {cities.length > 0 && <><h2 className="mt-6 text-xl font-bold">Explore by city</h2>
              <Link href="/locations" className="mr-5 text-brand-700 underline">All service locations</Link>
              {cities.map(c => <Link prefetch={false} className="inline-block py-3 pr-5 text-brand-700 underline" key={c.slug} href={"/locations/" + c.slug}>{c.city}</Link>)}</>}
          </div>
        </section>}

        <section className="mx-auto max-w-6xl px-4 py-14">
          <div
            id="mechanic-info"
            className="rounded-3xl bg-ink px-6 py-12 text-center text-white"
          >
            <h2 className="text-2xl font-bold sm:text-3xl">
              Are you a mechanic? Earn on your schedule.
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-slate-300">
              List your services, manage requests and track earnings.
            </p>
            <LinkButton className="mt-6" href="/mechanic/register">
              Start your application
            </LinkButton>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-16" aria-labelledby="faq">
          <h2 id="faq" className="mb-6 text-center text-2xl font-bold">
            FAQs
          </h2>
          <div className="space-y-3">
            <FaqList items={FAQS.slice(0, 5)} />
            <Link href="/faq" className="inline-block py-3 font-semibold text-brand-700 underline">All frequently asked questions</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
