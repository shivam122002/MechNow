import { googleNearby } from "@/server/google-places";
import { z } from "zod";
import { and, eq, inArray, sql } from "drizzle-orm";
import { profiles, user } from "@/db/schema";
import { getDatabase } from "@/db";
import { point } from "@/lib/distance";
import { categories } from "@/lib/catalog";
import { discover } from "@/server/customer";
import { publicMechanics } from "@/server/discovery-list";
import { api,requestId } from "@/server/errors";
import { matchesBusiness, nameKey, nearby } from "@/server/osm-listings";
import { overpass, settings, ProviderError } from "@/server/overpass";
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

// GET never spends a demo reservation. POST is an intentional search.
let windowEnd=0, requests=0, googleStarts=0;
async function search(request:Request,submitted:boolean){
  if(Date.now()>=windowEnd){windowEnd=Date.now()+60000;requests=0;googleStarts=0;}
  if(++requests>120 || (submitted && ++googleStarts>10))
    return Response.json({error:"Retry later."},{status:429});
  const params=new URL(request.url).searchParams;
  const input=Object.fromEntries(params);
  const parsed=schema.safeParse(input);
  if((submitted && (request.headers.get("x-mechnow-search")!=="places" ||
      request.headers.get("sec-fetch-site")==="cross-site")) ||
     !parsed.success || params.size!==new Set(params.keys()).size || !parsed.data.location)
    return Response.json({error:"Invalid discovery filters."},{status:400});

  const {location,service,type,range}=parsed.data;
  const correlationId=requestId();
  const failures:{provider:string;category:string}[]=[];
  function fail(provider:string,category:string){
    failures.push({provider,category});
    console.warn("discovery",{provider,category,correlationId});
  }
  const providers={registered:"ok",google:"skipped",osm:"skipped"};
  const registered=discover(input).then(publicMechanics).catch(()=>{
    providers.registered="unavailable";
    fail("registered","database");
    return [];
  });
  let config:ReturnType<typeof settings>|undefined;
  try{config=settings()}catch{providers.osm="unavailable";fail("osm","configuration")}
  const radius=range?Number(range):config?.radius??10;
  const enabled=process.env.EXTERNAL_MECHANIC_DISCOVERY_ENABLED!=="false";
  let google:Awaited<ReturnType<typeof googleNearby>>|undefined;
  if(enabled && submitted && (!type || type==="Car") && (!service || service==="General Repair")){
    try{
      google=await googleNearby(location,radius);
      providers.google=google.status;
      if(google.status==="limit" || google.status==="unavailable") fail("google",google.status);
    }catch{providers.google="unavailable";fail("google","unavailable")}
  }
  const googlePlaces=google?.googlePlaces??[];
  let externalMechanics:ExternalListing[]=[];
  if(enabled && config && !googlePlaces.length && (!service || ["General Repair","Tyre Puncture"].includes(service)) &&
    (!type || ["Car","Bike"].includes(type))){
    try{
      const candidates=await overpass.search(location,radius,config);
      const filtered=nearby(candidates,location,radius,service,type);
      externalMechanics=(await excludeMembers(filtered)).slice(0,config.max);
      providers.osm="ok";
    }catch(error){
      providers.osm="unavailable";
      fail("osm",error instanceof ProviderError
        ?error.category:"unavailable");
    }
  }
  const registeredMechanics=await registered;
  const unavailable=providers.registered!=="ok" && providers.osm!=="ok" && providers.google!=="ok";
  return Response.json({
    ...(submitted?{status:providers.google,allowed:google?.allowed??false}:{}),
    enabled,radius,registeredMechanics,googlePlaces,externalMechanics,
    providers,partial:failures.length>0,failures,correlationId
  },{status:unavailable?503:200,headers:{"Cache-Control":"private, no-store","X-Correlation-ID":correlationId}});
}
export const GET=api("external-mechanics","GET",(request:Request)=>search(request,false));
export const POST=api("external-mechanics","POST",(request:Request)=>search(request,true));
