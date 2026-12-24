import { z } from "zod";
import { distance } from "@/lib/distance";
import type { ExternalListing } from "@/lib/external-listing";

const coordinates = z.object({lat:z.number().min(-90).max(90),lon:z.number().min(-180).max(180)});
const element = z.object({
  type:z.enum(["node","way","relation"]), id:z.number().int().positive(),
  tags:z.record(z.string(),z.string()).default({}), center:coordinates.optional(),
  lat:z.number().optional(),lon:z.number().optional()
});
const response = z.object({elements:z.array(element).max(300),remark:z.never().optional()});

const categories = {
  car: { label:"Car repair", service:"General Repair", vehicle:"Car" },
  motorcycle: { label:"Motorcycle repair", service:"General Repair", vehicle:"Bike" },
  tyres: { label:"Tyre shop", service:"Tyre Puncture", vehicle:"" }
};
function classify(t: Record<string,string>): keyof typeof categories | undefined {
  if (["no","private"].includes(t.access) || t.disused === "yes") return;
  if (t.shop === "tyres") return "tyres";
  if (t.repair === "no") return;
  if (t.shop === "car_repair" || t.craft === "car_repair" ||
      (t.shop === "car" && t["service:vehicle:repair"] === "yes")) return "car";
  if (t.shop === "motorcycle" && (t["motorcycle:repair"] === "yes" || t["service:motorcycle:repair"] === "yes" || t.repair === "yes")) return "motorcycle";
}

function phone(raw:string) {
  const value=raw.trim().replace(/[().\s-]/g,"");
  return /^\+?\d{7,15}$/.test(value) ? value : "";
}
function website(raw?:string) {
  if (!raw || raw.length>500 || !URL.canParse(raw)) return;
  const url = new URL(raw);
  if (["http:","https:"].includes(url.protocol) && !url.username && !url.password) return url.href;
}
export function nameKey(name:string) {
  return name.toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
}

export function normalizeOSM(raw:unknown) {
  const result = response.parse(raw);
  return result.elements.flatMap(row => {
    const t = row.tags, kind = classify(t);
    const location = coordinates.safeParse(row.type==="node" ? row : row.center);
    if (!kind || !location.success) return [];
    const name = (t.name || t["name:en"] || "").trim().slice(0,160);
    const phones = [...new Set(["contact:phone","phone","contact:mobile","mobile"]
      .flatMap(k => (t[k] || "").split(/[;,]/)).map(phone).filter(Boolean))].slice(0,3);
    const address = (t["addr:full"] || ["housenumber","street","suburb","locality","city","state","postcode"]
      .map(k => t["addr:"+k]).filter(Boolean).join(", ")).slice(0,320);
    return [{
      id:"osm-"+row.type+"-"+row.id, name, kind, phones, address,
      website:website(t["contact:website"] || t.website), hours:t.opening_hours?.slice(0,240),
      coords:{lat:location.data.lat,lng:location.data.lon},
      puncture:t["service:vehicle:tyres"]==="yes" && t.repair==="yes" || t["tyres:repair"]==="yes"
    }];
  });
}
export type Candidate = ReturnType<typeof normalizeOSM>[number];
type Origin = Candidate["coords"];
export function matchesBusiness(a:{name:string;coords:Origin},b:{name:string;coords:Origin}) {
  const key=nameKey(a.name);
  return key.length>=4 && key===nameKey(b.name) && distance(a.coords,b.coords)<=0.075;
}
export function nearby(rows:Candidate[],origin:Origin,radius:number,service="",vehicle=""):ExternalListing[] {
  const sorted=rows.map(r=>({...r,km:distance(origin,r.coords)})).sort((a,b)=>a.km-b.km);
  const kept:ExternalListing[]=[];
  for(const row of sorted) {
    const {kind,puncture,...data}=row;
    const category=categories[kind];
    if (row.km>radius || (vehicle && vehicle!==category.vehicle) ||
        (service && (service!==category.service || (kind==="tyres" && !puncture)))) continue;
    if(kept.some(other=>other.id===row.id || matchesBusiness(other,row) ||
      (distance(other.coords,row.coords)<0.15 && row.phones.some(n=>other.phones.includes(n))))) continue;
    kept.push({...data,source:"OPENSTREETMAP",category:category.label,canBook:false});
  }
  return kept;
}
