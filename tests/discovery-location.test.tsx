import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { HeroSearch } from "@/components/customer/HeroSearch";
import { Locate } from "@/components/customer/Locate";
import { searchFilters } from "@/server/queries";
import { distance, point, within } from "@/lib/distance";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const label = "Tigariya, Mandsaur Nagar Tahsil, Mandsaur, Madhya Pradesh, India";
const match = { formattedAddress: label, lat: 24.08, lon: 75.078 };
const reply = () => Response.json({ results: [match] });
const area = () => screen.getByLabelText("Area or city");
const enter = (value: string) => fireEvent.change(area(), { target: { value } });

it("submits manual coordinates and a readable label, invalidating both on edit", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply()));
  const { container } = render(<HeroSearch categories={[]}/>);
  enter("Tigariya");
  fireEvent.click(screen.getByText("Search addresses"));
  fireEvent.click(await screen.findByText(label));
  const data = () => Object.fromEntries(new FormData(container.querySelector("form")!));
  expect(data()).toEqual({location:"24.08,75.078", source:"manual", label, service:""});
  expect(searchFilters.safeParse(data()).success).toBe(true);
  enter("Pune");
  expect(data()).toEqual({location:"Pune",service:""});
});

it("ignores old responses after edits", async () => {
  const pending = Promise.withResolvers<Response>();
  vi.stubGlobal("fetch", vi.fn().mockReturnValue(pending.promise));
  render(<Locate/>);
  enter("Tigariya");
  fireEvent.click(screen.getByText("Search addresses"));
  enter("Pune");
  await act(async () => pending.resolve(reply()));
  expect(screen.queryByText(label)).toBeNull();
  expect(area()).toHaveValue("Pune");
});

it("keeps service and distance units in km and rejects malformed selections", () => {
  expect(distance(point("24.08,75.078")!,point("24.09,75.078")!)).toBeCloseTo(1.112,2);
  expect(within("24.08,75.078","Mandsaur","24.09,75.078",1)).toBe(false);
  expect(within("24.08,75.078","Mandsaur","24.09,75.078",2)).toBe(true);
  expect(within("24.08,75.078","Mandsaur","",2)).toBe(false);
  for (const location of ["","91,75","24,181","24,","NaN,75",label]) {
    expect(searchFilters.safeParse({source:"manual",location}).success).toBe(false);
  }
  expect(searchFilters.safeParse({location:"Pune"}).success).toBe(true);
});
