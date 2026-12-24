import { googleNearby } from "@/server/google-places";
import { z } from "zod";
import { and, eq, inArray, sql } from "drizzle-orm";
import { profiles, user } from "@/db/schema";
import { getDatabase } from "@/db";
import { point } from "@/lib/distance";
import { categories } from "@/lib/catalog";
import { api } from "@/server/errors";
import { matchesBusiness, nameKey, nearby } from "@/server/osm-listings";
import { overpass, settings } from "@/server/overpass";
import type { ExternalListing } from "@/lib/external-listing";

const schema=z.strictObject({
  location:z.string().max(60).transform(point).refine(Boolean),
  range:z.enum(["5","10","20","50"]).optional(),
  service:z.string().trim().max(80).optional(),type:z.enum(categories).optional()
});

async function excludeMembers(rows:ExternalListing[]) {
  const keys=[...new Set(rows.map(m=>nameKey(m.name)).filter(k=>k.length>=4))];
  if(!keys.length) return rows;
  const business=sql<string>`${profiles.data}->>'business'`;
  const members=await getDatabase().select({name:business,location:sql<string>`${profiles.data}->>'point'`})
    .from(profiles).innerJoin(user,eq(user.id,profiles.id))
    .where(and(eq(user.role,"MECHANIC"),
      inArray(sql`regexp_replace(lower(${business}), '[^[:alnum:]]', '', 'g')`,keys))).limit(500);
  return rows.filter(row=>!members.some(m=>{
    const coords=point(m.location || "");
    return coords && matchesBusiness(row,{name:m.name,coords});
  }));
}

// Global per-worker cap also protects installations without a trusted proxy.
let windowEnd=0, requests=0;
export const GET=api("external-mechanics","GET",async (request:Request)=>{
  if(Date.now()>=windowEnd){windowEnd=Date.now()+60000;requests=0;}
  if(++requests>120) return Response.json({error:"Retry later."},{status:429});
  const params=new URL(request.url).searchParams;
  const parsed=schema.safeParse(Object.fromEntries(params));
  if(!parsed.success || params.size!==new Set(params.keys()).size || !parsed.data.location)
    return Response.json({error:"Invalid discovery filters."},{status:400});
  const {location,service,type,range}=parsed.data;
  const c=settings(),radius=range?Number(range):c.radius;
  const reply=(externalMechanics:ExternalListing[])=>Response.json({
    enabled:c.enabled==="true",radius,externalMechanics
  },{headers:{"Cache-Control":"private, no-store"}});
  if(c.enabled==="false" || (service && !["General Repair","Tyre Puncture"].includes(service)) ||
     (type && !["Car","Bike"].includes(type))) return reply([]);
  try {
    const candidates=await overpass.search(location,radius,c);
    const filtered=nearby(candidates,location,radius,service,type);
    return reply((await excludeMembers(filtered)).slice(0,c.max));
  } catch(error) {
    console.warn("external-mechanics unavailable",{category:error instanceof Error ? error.name : "provider"});
    return Response.json({error:"External nearby listings are temporarily unavailable."},{status:503});
  }
});

let googleWindow=0, starts=0;
export const POST=api("external-mechanics","POST",async (request:Request)=>{
  if(Date.now()>=googleWindow){googleWindow=Date.now()+60000;starts=0;}
  if(++starts>10) return Response.json({error:"Retry later."},{status:429});
  const params=new URL(request.url).searchParams;
  const parsed=schema.pick({location:true,range:true}).safeParse(Object.fromEntries(params));
  if(request.headers.get("x-mechnow-search")!=="places" || request.headers.get("sec-fetch-site")==="cross-site"
    || params.size!==new Set(params.keys()).size || !parsed.success || !parsed.data.location)
    return Response.json({error:"Invalid request."},{status:400});
  const {location,range}=parsed.data;
  const response=await googleNearby(location,range?Number(range):settings().radius);
  return Response.json(response,{headers:{"Cache-Control":"private, no-store"}});
});
