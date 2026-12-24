import {requestId} from "./errors";
import { z } from "zod";
import { getDatabase } from "@/db";
import type { GoogleShop } from "@/lib/external-listing";

export function demoConfig(){
  const e=process.env;
  const limit=Number(e.GOOGLE_PLACES_DAILY_REQUEST_LIMIT ?? 80);
  const timeout=Number(e.GOOGLE_PLACES_REQUEST_TIMEOUT_MS ?? 8000);
  const key=e.GOOGLE_PLACES_API_KEY?.trim();
  if(e.NODE_ENV==="production" || e.GOOGLE_PLACES_ENABLED!=="true" ||
    e.GOOGLE_PLACES_MODE!=="demo" || e.GOOGLE_PLACES_UNBILLED_CONFIRMED!=="true" ||
    e.EXTERNAL_MECHANIC_DISCOVERY_ENABLED==="false" || !key ||
    !Number.isInteger(limit)||limit<1||limit>80||!Number.isInteger(timeout)||timeout<500||timeout>15000) return;
  return {limit,timeout,key};
}

// One atomic admission per outgoing request across all workers. Never refund failures.
export async function reserve(limit:number){
  const result=await getDatabase().$client.query(
    `INSERT INTO places_budget(day,requests)
     VALUES (to_char(now() AT TIME ZONE 'America/Los_Angeles','YYYY-MM-DD'),1)
     ON CONFLICT(day) DO UPDATE SET requests=places_budget.requests+1
     WHERE NOT places_budget.blocked AND places_budget.requests < $1 RETURNING day`,[limit]);
  return result.rows[0]?.day as string|undefined;
}
async function block(day:string){
  await getDatabase().$client.query("UPDATE places_budget SET blocked=true WHERE day=$1",[day]);
}

const mask=["id","displayName","formattedAddress","googleMapsUri","attributions",
  "nationalPhoneNumber","regularOpeningHours"].map(field=>"places."+field).join(",");
const https=z.string().url().refine(url=>url.startsWith("https://"));
const place=z.object({
  id:z.string().regex(/^[\w-]{1,256}$/),displayName:z.object({text:z.string().min(1)}),
  formattedAddress:z.string().optional(),nationalPhoneNumber:z.string().optional(),
  regularOpeningHours:z.object({weekdayDescriptions:z.array(z.string()).optional()}).optional(),
  googleMapsUri:https.refine(v=>/^(?:maps\.|www\.)?google\.com$/.test(new URL(v).hostname)),
  attributions:z.array(z.object({provider:z.string(),providerUri:https.optional()})).default([])
});
function normalize(raw:unknown){
  const {places}=z.object({places:z.array(place).max(20).default([])}).parse(raw);
  const unique=new Map<string,GoogleShop>();
  for(const p of places){
    const id="google-"+p.id;
    const phone=p.nationalPhoneNumber?.replace(/[().\s-]/g,"");
    unique.set(id,{id,source:"GOOGLE_PLACES",canBook:false,name:p.displayName.text,
      address:p.formattedAddress,url:p.googleMapsUri,hours:p.regularOpeningHours?.weekdayDescriptions,
      phone:phone && /^\+?\d{7,15}$/.test(phone)?phone:undefined,credits:p.attributions});
  }
  return [...unique.values()];
}
type Status="disabled"|"limit"|"unavailable"|"ok";
function result(status:Status,googlePlaces:GoogleShop[]=[]) {
  return {status,enabled:status!=="disabled",allowed:status==="ok",googlePlaces};
}
const pending=new Map<string,Promise<ReturnType<typeof result>>>();
let pauseUntil=0;
export function googleNearby(center:{lat:number;lng:number},radius:number){
  const config=demoConfig();
  if(!config) return Promise.resolve(result("disabled"));
  const {lat,lng}=center;
  if(!(Math.abs(lat)<=90 && Math.abs(lng)<=180 && Number.isInteger(radius)&&radius>=1&&radius<=50))
    return Promise.resolve(result("unavailable"));
  const body=JSON.stringify({includedTypes:["car_repair"],maxResultCount:20,rankPreference:"DISTANCE",
    locationRestriction:{circle:{center:{latitude:lat,longitude:lng},radius:radius*1000}}});
  const current=pending.get(body);
  if(current) return current;
  if(Date.now()<pauseUntil || pending.size>=2) return Promise.resolve(result("unavailable"));
  const start=Date.now();
  let httpStatus:number|null=null;
  let category="budget";
  const log=()=>console.warn("discovery",{provider:"google",category,httpStatus,
    correlationId:requestId(),retryCount:0,timeoutMs:config.timeout,durationMs:Date.now()-start});
  const task=(async()=>{
    const day=await reserve(config.limit);
    if(!day) return result("limit");
    category="network";
    const response=await fetch("https://places.googleapis.com/v1/places:searchNearby",{
      method:"POST",redirect:"error",cache:"no-store",body,signal:AbortSignal.timeout(config.timeout),
      headers:{"Content-Type":"application/json","X-Goog-Api-Key":config.key,"X-Goog-FieldMask":mask}
    });
    httpStatus=response.status;
    category=response.ok?"invalid_response":"http";
    if(response.status===429){
      category="quota";log();
      pauseUntil=Date.now()+60000;
      await block(day);
      return result("limit");
    }
    if(!response.ok) throw new Error("Places unavailable");
    return result("ok",normalize(await response.json()));
  })().catch(error=>{if(error instanceof Error && error.name==="TimeoutError") category="timeout";log();pauseUntil=Date.now()+60000;return result("unavailable")})
    .finally(()=>pending.delete(body));
  pending.set(body,task);
  return task;
}
