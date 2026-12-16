import { expect, it } from "vitest";
import { within } from "../src/lib/distance";
it("matches city names without case sensitivity", () =>
  expect(within("pune", "Pune", "", 5)).toBe(true));
it("excludes missing and distant coordinates", () => {
  expect(within("18,73", "Pune", "", 5)).toBe(false);
  expect(within("18,73", "Pune", "19,73", 5)).toBe(false);
  expect(within("18,73", "Pune", "18.01,73", 5)).toBe(true);
});
