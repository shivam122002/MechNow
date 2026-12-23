import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/layout/SiteHeader";
import { LinkButton } from "@/components/ui/button";
import { parentHub, StructuredData } from "./StructuredData";
import { current } from "@/server/profile";
import { dashboard } from "@/server/access";

export async function GuidePage({ path, label, summary, href, service, city, children }: {
  path: string; label: string; summary: string; href: string; service?: string; city?: string; children: React.ReactNode
}) {
  const parent = parentHub(path);
  const viewer = await current();
  return <>
    <SiteHeader signedIn={!!viewer} homeHref={viewer ? dashboard(viewer.role) : "/"} />
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <StructuredData path={path} label={label} service={service} city={city}/>
      <nav aria-label="Breadcrumb" className="text-sm"><Link className="text-brand-700 underline" href="/">Home</Link> / {parent && <><Link className="text-brand-700 underline" href={parent.path}>{parent.name}</Link> / </>}<span aria-current="page">{label}</span></nav>
      <h1 className="text-3xl font-bold sm:text-5xl">{label}</h1>
      <p className="text-lg text-slate-600">{summary}</p>
      <LinkButton href={href}>Find a mechanic</LinkButton>
      <div className="space-y-4 rounded-2xl border border-line bg-white p-5 leading-relaxed [&_h2]:text-xl [&_h2]:font-bold">{children}</div>
      <p>Availability depends on the vehicle and service address. <Link className="text-brand-700 underline" href="/#how">How booking works</Link></p>
    </main>
    <SiteFooter />
  </>;
}
