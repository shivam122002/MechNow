import { describe, expect, it } from "vitest";
import { calculateEarnings, PLATFORM_FEE_PERCENT } from "@/server/payments";

describe("payment and earnings rules", () => {
  it("calculates the configured platform fee and mechanic net", () => {
    expect(PLATFORM_FEE_PERCENT).toBe(10);
    expect(calculateEarnings(1000)).toEqual({gross:1000,platformFee:100,net:900});
    expect(calculateEarnings(999)).toEqual({gross:999,platformFee:99,net:900});
  });
});
