import { z } from "zod";
import { normalizeOSM, type Candidate } from "./osm-listings";

const endpoint = z.string().url().refine(value=>{
  const u=new URL(value);
  return u.protocol==="https:" && !u.username && !u.password && !u.search && !u.hash;
});
const number=(min:number,max:number,fallback:number)=>z.coerce.number().int().min(min).max(max).default(fallback);
export function settings() {
  return z.object({
    enabled:z.enum(["true","false"]).default("true"),
    url:endpoint.default("https://overpass.private.coffee/api/interpreter"),
    fallback:endpoint.optional(), ttl:number(60,86400,3600), radius:number(1,50,10),
    max:number(1,100,50), timeout:number(500,15000,8000)
  }).parse({
    enabled:process.env.EXTERNAL_MECHANIC_DISCOVERY_ENABLED,
    url:process.env.EXTERNAL_MECHANIC_OVERPASS_URL || undefined,
    fallback:process.env.EXTERNAL_MECHANIC_FALLBACK_URL || undefined,
    ttl:process.env.EXTERNAL_MECHANIC_CACHE_TTL_SECONDS,
    radius:process.env.EXTERNAL_MECHANIC_SEARCH_RADIUS_KM,
    max:process.env.EXTERNAL_MECHANIC_MAX_RESULTS,
    timeout:process.env.EXTERNAL_MECHANIC_REQUEST_TIMEOUT_MS
  });
}
type Config=ReturnType<typeof settings>;
class ProviderError extends Error {
  constructor(readonly retry:boolean){super("Overpass response unavailable");}
}
async function fetchArea(url:string,query:string,timeout:number) {
  const res=await fetch(url,{method:"POST",body:new URLSearchParams({data:query}).toString(),
    cache:"no-store",redirect:"error",signal:AbortSignal.timeout(timeout),
    headers:{"Content-Type":"application/x-www-form-urlencoded",Accept:"application/json","User-Agent":"MechNow/1.0 ("+(process.env.EXTERNAL_MECHANIC_SITE_URL || process.env.SEO_SITE_URL || "MechNow automotive repair directory")+"; nearby automotive repair directory)"}});
  if(!res.ok || !res.body) {console.warn("Overpass HTTP "+res.status);throw new ProviderError(res.status>=500);}
  const reader=res.body.getReader(), decoder=new TextDecoder();
  let json="",bytes=0;
  for(;;){
    const chunk=await reader.read();
    if(chunk.done) break;
    bytes+=chunk.value.byteLength;
    if(bytes>1500000){await reader.cancel();throw new ProviderError(false);}
    json+=decoder.decode(chunk.value,{stream:true});
  }
  return normalizeOSM(JSON.parse(json+decoder.decode()));
}

export class Overpass {
  private cache=new Map<string,{expires:number;rows:Candidate[]}>();
  private pending=new Map<string,Promise<Candidate[]>>();
  private cooldown=0;
  private starts:number[]=[];
  async search(origin:{lat:number;lng:number},radius:number,c:Config){
    // A coarse cell plus a 1 km margin covers rounding at the equator.
    const lat=origin.lat.toFixed(2),lng=origin.lng.toFixed(2);
    const key=JSON.stringify(["repair-v1",c.url,c.fallback,lat,lng,radius]);
    const now=Date.now(),hit=this.cache.get(key);
    if(hit && hit.expires>now) return hit.rows;
    const flight=this.pending.get(key);
    if(flight) return flight;
    this.starts=this.starts.filter(t=>now-t<60000);
    if(now<this.cooldown || this.pending.size>=2 || this.starts.length>=10) throw new ProviderError(false);
    this.starts.push(now);
    // Use the spatial index first. nearby() applies the exact circle afterwards.
    const delta=(radius+1)/110;
    const south=Math.max(-90,Number(lat)-delta), north=Math.min(90,Number(lat)+delta);
    const width=delta/Math.cos(Math.max(Math.abs(south),Math.abs(north))*Math.PI/180);
    const west=Number(lng)-width,east=Number(lng)+width;
    const area=west < -180 || east > 180
      ? "(around:"+((radius+1)*1000)+","+lat+","+lng+")"
      : "("+[south,west,north,east].map(n=>n.toFixed(6)).join(",")+")";
    const seconds=Math.max(1,Math.ceil(c.timeout/1000)-1);
    const shops=["car_repair","tyres","car","motorcycle"].map(tag=>'nwr["shop"="'+tag+'"]'+area+';').join("");
    const query='[out:json][timeout:'+seconds+'];('+shops+'nwr["craft"="car_repair"]'+area+';);out body center 300;';
    const load=this.request(c,query).then(rows=>{
      if(this.cache.size>=128) this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(key,{rows,expires:Date.now()+c.ttl*1000});
      return rows;
    }).catch(error=>{
      this.cooldown=Date.now()+60000;
      throw error;
    }).finally(()=>this.pending.delete(key));
    this.pending.set(key,load);
    return load;
  }
  private async request(c:Config,query:string) {
    for(let attempt=0; ;attempt++){
      try {
        return await fetchArea(attempt && c.fallback ? c.fallback : c.url,query,c.timeout);
      } catch(error) {
        console.warn("Overpass lookup failed: "+(error instanceof Error ? error.name : "unknown"));
        const transient=error instanceof ProviderError ? error.retry :
          error instanceof TypeError || (error instanceof Error && error.name==="TimeoutError");
        if(!transient || attempt>=1) throw error;
        await new Promise(resolve=>setTimeout(resolve,300*2**attempt+Math.random()*200));
      }
    }
  }
}
export const overpass=new Overpass();
