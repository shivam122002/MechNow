import { api } from "@/server/errors";
import { z } from "zod";
import { serverEnv } from "@/lib/env";

const querySchema=z.object({mode:z.enum(["search","reverse"]),q:z.string().trim().min(3).max(120).optional(),lat:z.coerce.number().min(-90).max(90).optional(),lon:z.coerce.number().min(-180).max(180).optional()});
type Result={place_id?:number;lat:number|string;lon:number|string;display_name:string;address?:Record<string,string>};
const cache=new Map<string,{at:number;data:Result[]}>();
let lastRequest=0;
function normalize(item:Result) {
  const a=item.address ?? {};
  const number = z.union([z.number(), z.string().trim().min(1)]).pipe(z.coerce.number());
  const lat = number.pipe(z.number().min(-90).max(90)).parse(item.lat);
  const lon = number.pipe(z.number().min(-180).max(180)).parse(item.lon);
  z.string().trim().min(1).max(512).parse(item.display_name);
  return {lat,lon,placeId:item.place_id == null ? undefined : String(item.place_id),formattedAddress:item.display_name,locality:a.suburb ?? a.neighbourhood ?? a.village ?? a.town ?? a.city_district,city:a.city ?? a.town ?? a.municipality ?? a.village,state:a.state,postalCode:a.postcode,landmark:a.amenity ?? a.road};
}
async function handleGET(request:Request) {
  const parsed=querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success || (parsed.data.mode==="search" && !parsed.data.q) || (parsed.data.mode==="reverse" && (parsed.data.lat===undefined || parsed.data.lon===undefined))) return Response.json({error:"Invalid geocoding request"},{status:400});
  const p=parsed.data; const key=p.mode==="search" ? `s:${p.q!.toLowerCase()}` : `r:${p.lat!.toFixed(5)},${p.lon!.toFixed(5)}`; const fresh=cache.get(key);
  if (fresh && Date.now()-fresh.at<86400000) return Response.json({results:fresh.data.map(normalize)});
  const wait=Math.max(0,1000-(Date.now()-lastRequest)); if(wait) await new Promise(r=>setTimeout(r,wait)); lastRequest=Date.now();
  const url=new URL(p.mode==="search" ? "/search" : "/reverse",serverEnv.NOMINATIM_URL);
  url.search=p.mode==="search" ? new URLSearchParams({q:p.q!,format:"jsonv2",addressdetails:"1",limit:"5",countrycodes:"in"}).toString() : new URLSearchParams({lat:String(p.lat),lon:String(p.lon),format:"jsonv2",addressdetails:"1",zoom:"18"}).toString();
  try { const result=await fetch(url,{signal:AbortSignal.timeout(8000),headers:{"User-Agent":serverEnv.NOMINATIM_USER_AGENT,Referer:serverEnv.BETTER_AUTH_URL,Accept:"application/json"},cache:"no-store"}); if(!result.ok) return Response.json({error:"Address lookup is temporarily unavailable."},{status:502}); const raw=await result.json() as Result[] | Result; const data=p.mode==="search" ? raw as Result[] : [raw as Result]; const results=data.map(normalize); cache.set(key,{at:Date.now(),data}); return Response.json({results}); } catch { return Response.json({error:"Address lookup is temporarily unavailable."},{status:502}); }
}

export const GET = api("geocoding","GET",handleGET);
