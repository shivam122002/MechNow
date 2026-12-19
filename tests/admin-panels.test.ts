import { expect, it, vi } from "vitest";
import { analytics, monthlyBookings } from "@/server/admin";

const execute = vi.hoisted(() => vi.fn());
vi.mock("@/db", () => ({ getDatabase: () => ({ execute }) }));

it("keeps successful and empty reports distinct from failed reads", async () => {
  const log = vi.spyOn(console,"error").mockImplementation(()=>{});
  try {
    execute.mockRejectedValueOnce(new Error("private SQL", {cause: Object.assign(new Error(), {code:"53300"})}))
      .mockResolvedValueOnce({rows:[{bookings:"3"}]})
      .mockResolvedValue({rows:[]});
    expect(await analytics(30)).toEqual([null,[{bookings:"3"}],[],[]]);
    expect(log).toHaveBeenCalledWith("Admin read failed",{panel:"registrations",code:"53300"});
  } finally { log.mockRestore(); }
});

it("loads the dashboard trend with one query",async()=>{
  execute.mockReset().mockResolvedValue({rows:[]});
  expect(await monthlyBookings()).toEqual([]);
  expect(execute).toHaveBeenCalledTimes(1);
});
