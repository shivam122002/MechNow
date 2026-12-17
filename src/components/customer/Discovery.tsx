import { discover, type Query, type overview } from "@/server/customer";
import { names } from "@/server/categories";
import { Directory } from "./Directory";

export async function Discovery({q, garage, address=""}:{
  q:Query; garage?:Awaited<ReturnType<typeof overview>>["garage"]; address?:string
}) {
  const [services, rows] = await Promise.all([names(), discover(q)]);
  // Explicit allowlist for the public client boundary. Only show approximate coverage.
  const list = rows.map(({id,name,options,average,reviewCount,radius,coords,km})=>({
    id,name:name?.trim() || "Verified mechanic",average,reviewCount,
    radius:radius && radius>0 && radius<=200 ? radius : null,
    coords:coords ? {lat:+coords.lat.toFixed(2),lng:+coords.lng.toFixed(2)} : null,
    km:km===null ? null : +km.toFixed(1),
    options:options.map(({name,types,price})=>({name,types,price:/^[1-9]\d{0,6}$/.test(price)?Number(price):null}))
  }));
  return <Directory key={JSON.stringify(q)} q={q} services={services} list={list} address={address}
    garage={garage?.map(({id,registration,type})=>({id,registration,type}))}/>;
}
