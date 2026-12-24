// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { activeGuides, localPages } from "@/server/seo";
import { guides } from "@/lib/service-guides";
import { services } from "@/lib/catalog";

const { listings, citySupply } = vi.hoisted(() => ({ listings: vi.fn(), citySupply: vi.fn() }));
vi.mock("@/server/categories", () => ({ listings }));
vi.mock("@/server/city-supply", () => ({ citySupply }));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

it("consolidates the production homepage, social URLs and robots sitemap on www", async () => {
  const { pageMeta, site } = await import("@/lib/seo");
  const { default: robots } = await import("@/app/robots");
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("SEO_NOINDEX", "false");
  for (const origin of ["", "https://mehcnow.online", "https://www.mehcnow.online"]) {
    vi.stubEnv("SEO_SITE_URL", origin);
    const base = "https://www.mehcnow.online";
    expect(site().origin).toBe(base);
    const meta = pageMeta("/", "MechNow", "Repair");
    expect(meta.alternates?.canonical).toBe(base + "/");
    expect(meta.openGraph?.url).toBe(base + "/");
    expect(robots().sitemap).toBe(base + "/sitemap.xml");
  }
});

it("limits service pages to active categories and compatible vehicles", async () => {
  expect(guides.every(g => services.includes(g.category))).toBe(true);
  expect(new Set(guides.map(g => g.slug)).size).toBe(guides.length);
  listings.mockResolvedValue([{ name: "General Repair", types: ["Car"] }]);
  expect((await activeGuides()).map(g => g.slug)).toEqual(["car-repair"]);
});

it("does not load or publish unreviewed cities", async () => {
  vi.stubEnv("SEO_REVIEWED_CITIES", "");
  expect(await localPages()).toEqual([]);
  expect(citySupply).not.toHaveBeenCalled();
});

it("publishes only reviewed cities with matching supply", async () => {
  vi.stubEnv("SEO_REVIEWED_CITIES", "Mumbai, Pune, Indore");
  citySupply.mockResolvedValue([{slug:"pune",service:"Oil Change"}]);
  expect(await localPages()).toEqual([expect.objectContaining({ city: "Pune", services: ["Oil Change"] })]);
});

it("reads origin and indexing policy after module import", async () => {
  const { pageMeta, site } = await import("@/lib/seo");
  vi.stubEnv("SEO_SITE_URL", "https://example.org");
  vi.stubEnv("SEO_NOINDEX", "true");
  expect(site().origin).toBe("https://example.org");
  const meta = pageMeta("/faq", "FAQ", "Questions");
  expect(meta.alternates?.canonical).toBe("https://example.org/faq");
  expect(meta.robots).toMatchObject({ index:false });
  vi.stubEnv("SEO_SITE_URL", "https://example.net");
  expect(site().origin).toBe("https://example.net");
});
