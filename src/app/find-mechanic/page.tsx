import { Discovery } from "@/components/customer/Discovery";
import { current } from "@/server/profile";
import { SiteHeader, SiteFooter } from "@/components/layout/SiteHeader";
import { dashboard } from "@/server/access";

export const dynamic = "force-dynamic";

export default async function Find({searchParams}:{searchParams:Promise<Record<string,string>>}) {
  const viewer=await current();
  return <>
    <SiteHeader signedIn={!!viewer} homeHref={viewer ? dashboard(viewer.role) : "/"}/>
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-6">
      <h1 className="text-3xl font-bold">Find a mechanic near you</h1>
      <Discovery q={await searchParams}/>
    </main>
    <SiteFooter/>
  </>;
}
