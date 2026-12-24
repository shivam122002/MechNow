import { demoConfig } from "@/server/google-places";
import { searchFilters } from "@/server/queries";
import { discover, type Query, type overview } from "@/server/customer";
import { names } from "@/server/categories";
import { Directory } from "./Directory";

export async function Discovery({q, garage, address=""}:{
  q:Query; garage?:Awaited<ReturnType<typeof overview>>["garage"]; address?:string
}) {
  const parsed = searchFilters.safeParse(q);
  if (!parsed.success) {
    const invalidLocation = parsed.error.issues.some(issue => ["location","source","label"].includes(String(issue.path[0])));
    return <div role="alert" className="rounded-xl border border-line bg-white p-5">
      <p>{invalidLocation ? "We couldn't identify this location. Please select a location from the suggestions." : "Invalid filters. Please try again."}</p>
      <a className="font-semibold text-brand-700 underline" href={garage ? "/customer/find" : "/find-mechanic"}>Reset search</a>
    </div>;
  }
  const [services, rows] = await Promise.all([names(), discover(q)]);
  // Explicit allowlist for the public client boundary. Only show approximate coverage.
  const list = rows.map(({id,name,options,average,reviewCount,radius,coords,km})=>({
    source:"MECHNOW" as const,canBook:true as const,id,name:name?.trim() || "Verified mechanic",average,reviewCount,
    radius:radius && radius>0 && radius<=200 ? radius : null,
    coords:coords ? {lat:+coords.lat.toFixed(2),lng:+coords.lng.toFixed(2)} : null,
    km:km===null ? null : +km.toFixed(1),
    options:options.map(({name,types,price})=>({name,types,price:/^[1-9]\d{0,6}$/.test(price)?Number(price):null}))
  }));
  return <Directory google={!!demoConfig()} q={parsed.data} services={services} list={list} address={address}
    garage={garage?.map(({id,registration,type})=>({id,registration,type}))}/>;
}
