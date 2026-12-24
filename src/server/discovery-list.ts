import type { discover } from "./customer";

export function publicMechanics(rows:Awaited<ReturnType<typeof discover>>){
  // Explicit allowlist for the public client boundary. Only show approximate coverage.
  return rows.map(({id,name,options,average,reviewCount,radius,coords,km})=>({
    source:"MECHNOW" as const,canBook:true as const,id,name:name?.trim() || "Verified mechanic",average,reviewCount,
    radius:radius && radius>0 && radius<=200 ? radius : null,
    coords:coords ? {lat:+coords.lat.toFixed(2),lng:+coords.lng.toFixed(2)} : null,
    km:km===null ? null : +km.toFixed(1),
    options:options.map(({name,types,price})=>({name,types,price:/^[1-9]\d{0,6}$/.test(price)?Number(price):null}))
  }));
}
