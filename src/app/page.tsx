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

import { SiteHeader, SiteFooter } from "@/components/layout/SiteHeader";

const STEPS = [
  ["Share your location", "Tap once. Or drop a pin on the map if you prefer."],
  [
    "Describe the problem",
    "Pick your vehicle and the issue. Add photos if useful.",
  ],
  ["Get matched", "The best nearby verified mechanic accepts your request."],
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
    "Fast arrival",
    "Smart matching considers distance, ETA, rating and expertise.",
  ],
  [
    MapPinned,
    "Live tracking",
    "See your mechanic's position, route and arrival time.",
  ],
  [
    CreditCard,
    "Transparent pricing",
    "Itemised estimate you approve before work starts.",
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
const TESTIMONIALS = [
  [
    "Aarav S.",
    "My bike died on the ring road at night. A mechanic was there in 15 minutes.",
  ],
  [
    "Meera I.",
    "The estimate was clear and I approved it from my phone. No haggling.",
  ],
  ["Rohan G.", "Tracking the mechanic on the map took away all the anxiety."],
];

export default function Home() {
  const cats = [
    "General Repair",
    "Engine Repair",
    "Battery Problems",
    "Tyre Puncture",
    "Brake Repair",
    "Oil Change",
    "Vehicle Maintenance",
    "Emergency Assistance",
    "Towing",
    "Electrical Issues",
    "AC Repair",
    "Other Services",
  ].map((name, i) => ({
    name,
    id: name,
    icon: [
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
    ][i],
  }));
  return (
    <>
      <SiteHeader />
      <main id="main">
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
              <LinkButton href="#svc" variant="ghost">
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
                <a
                  key={c.id}
                  href={`/find-mechanic?service=${c.id}`}
                  className="flex items-center gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-brand-500 hover:bg-brand-50"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                    <Icon name={c.icon} />
                  </span>
                  <span className="text-sm font-semibold">{c.name}</span>
                </a>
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

        <section className="bg-white py-14" aria-labelledby="testi">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="testi" className="text-center text-2xl font-bold">
              What riders say
            </h2>
            <p className="mt-1 text-center text-xs text-muted">
              Illustrative customer stories
            </p>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {TESTIMONIALS.map(([n, t]) => (
                <Card key={n} className="p-5">
                  <p className="text-sm">“{t}”</p>
                  <p className="mt-3 text-sm font-semibold">{n}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14">
          <div
            id="mechanic-info"
            className="rounded-3xl bg-ink px-6 py-12 text-center text-white"
          >
            <h2 className="text-2xl font-bold sm:text-3xl">
              Are you a mechanic? Earn on your schedule.
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-slate-300">
              Get nearby jobs, transparent commission and weekly earnings
              visibility.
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
            {FAQS.slice(0, 5).map(([q, a]) => (
              <details
                key={q}
                className="rounded-2xl border border-line bg-white p-4"
              >
                <summary className="cursor-pointer font-semibold">{q}</summary>
                <p className="mt-2 text-sm text-slate-700">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
