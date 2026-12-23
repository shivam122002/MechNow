import { cache } from "react";
import { guides } from "@/lib/service-guides";
import { listings } from "./categories";
import { discover } from "./customer";

export const activeGuides = cache(async () => {
  const categories = await listings();
  return guides.filter(g => categories.some(c => c.name === g.category &&
    (!g.vehicle || c.types.includes(g.vehicle))));
});

// Enable each city only after local editorial and coverage review.
const cities = [
  ["Mumbai", "For a breakdown near the Western Express Highway, include the direction of travel and whether you are on the main carriageway or a service road. For a workshop visit, specify the east or west side of the station."],
  ["Pune", "For a pickup around Hinjawadi, specify the phase and nearest gate. On the Mumbai–Pune corridor, distinguish the expressway from the old highway and confirm access with the mechanic."],
  ["Indore", "Around Vijay Nagar, give the nearest crossing and your direction on AB Road. For a vehicle inside a market or residential complex, identify the accessible entrance."],
  ["Bhopal", "Specify Old Bhopal or the relevant New Market or MP Nagar locality. Near the lakes, share a road entrance and landmark because straight-line distance can be misleading."],
  ["Jaipur", "Inside the walled city, name the nearest gate and bazaar. Confirm whether the mechanic can reach the vehicle through the lane before agreeing to a visit."],
  ["Ahmedabad", "Near the Sabarmati, specify the riverbank and closest bridge. Distinguish a riverfront access road from the road above when sharing the meeting point."],
  ["Bengaluru", "On Outer Ring Road, include the nearest junction and direction of travel. For a vehicle inside a tech park, confirm the entry gate and visitor access."],
  ["Hyderabad", "On the Outer Ring Road, share the nearest exit number and confirm roadside access. For a vehicle in HITEC City, add the building entrance and parking level."],
];
export const localPages = cache(async () => {
  const reviewed = new Set(process.env.SEO_REVIEWED_CITIES?.toLowerCase().split(",").map(s => s.trim()));
  const pages = [];
  const providers = cities.some(([city]) => reviewed.has(city.toLowerCase()))
    ? (await discover({})).filter(m => !m.id.startsWith("mnqa")) : [];
  for (const [city, details] of cities) {
    const slug = city.toLowerCase();
    if (!reviewed.has(slug)) continue;
    const local = providers.filter(m => m.area.trim().toLowerCase() === slug);
    const services = [...new Set(local.flatMap(m => m.skills))].sort();
    if (services.length) pages.push({ city, slug, details, services });
  }
  return pages;
});
