// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { activeGuides, localPages } from "@/server/seo";
import { guides } from "@/lib/service-guides";
import { services } from "@/lib/catalog";

const { listings, discover } = vi.hoisted(() => ({ listings: vi.fn(), discover: vi.fn() }));
vi.mock("@/server/categories", () => ({ listings }));
vi.mock("@/server/customer", () => ({ discover }));
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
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
  expect(discover).not.toHaveBeenCalled();
});

it("excludes QA providers, unavailable cities and partial location matches", async () => {
  vi.stubEnv("SEO_REVIEWED_CITIES", "Mumbai, Pune, Indore");
  discover.mockResolvedValue([
    { id: "mnqa1", area: "Mumbai", skills: ["General Repair"] },
    { id: "test1", area: "Navi Mumbai", skills: ["Brake Repair"] },
    { id: "test2", area: "pune", skills: ["Oil Change"] }
  ]);
  expect(await localPages()).toEqual([expect.objectContaining({ city: "Pune", services: ["Oil Change"] })]);
});
