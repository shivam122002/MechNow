import type { Metadata } from "next";

export function site() {
  const origin = new URL(process.env.SEO_SITE_URL ||
    (process.env.VERCEL_ENV === "production" ? "https://www.mehcnow.online" : process.env.BETTER_AUTH_URL || "http://localhost:3000"));
  if (!["http:", "https:"].includes(origin.protocol) || origin.username || origin.password) {
    throw new Error("Configure a public HTTP(S) origin for SEO_SITE_URL");
  }
  if (["mehcnow.online", "www.mehcnow.online"].includes(origin.hostname)) {
    return new URL("https://www.mehcnow.online");
  }
  return new URL(origin.origin);
}
export const absolute = (path: string) => new URL(path, site()).href;
export const publish = () => process.env.VERCEL_ENV !== "preview" && process.env.SEO_NOINDEX !== "true";
export const hidden = { index: false, follow: false };
export function pageMeta(path: string, title: string, description: string, index = true): Metadata {
  const url = absolute(path);
  const images = [{ url: absolute("/share.png"), width: 1200, height: 630, alt: "MechNow roadside assistance" }];
  return {
    title, description, alternates: { canonical: url },
    robots: { index: publish() && index, follow: true },
    openGraph: { type: "website", locale: "en_IN", siteName: "MechNow", title, description, url, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export const homeTitle = "Roadside Assistance & Vehicle Repair in India | MechNow";
export const directoryTitle = "Find a Verified Mechanic Near You | MechNow";
export const directoryText = "Compare mechanics by service, vehicle type and area. Check available prices and reviews before requesting help for your bike, scooter, car or truck.";
