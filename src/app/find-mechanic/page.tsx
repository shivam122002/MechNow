import { directoryTitle, directoryText, pageMeta } from "@/lib/seo";
import { StructuredData } from "@/components/public/StructuredData";

type Props = { searchParams: Promise<Record<string,string>> };
export async function generateMetadata({ searchParams }: Props) {
  return pageMeta("/find-mechanic", directoryTitle, directoryText, !Object.keys(await searchParams).length);
}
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
      <StructuredData path="/find-mechanic" label="Find a mechanic" />
      <h1 className="text-3xl font-bold">Find a mechanic near you</h1>
      <p className="text-muted">Choose a service and vehicle type. Use your location for distance filters or enter an area to browse nearby listings.</p>
      <Discovery q={await searchParams}/>
    </main>
    <SiteFooter/>
  </>;
}
