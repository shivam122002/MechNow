import { expect, it, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { ServiceChoice } from "@/components/customer/ServiceChoice";
import { catalog, steps } from "@/server/work";

vi.mock("@/db", () => ({ getDatabase: vi.fn() }));

it("keeps approval and payment out of mechanic transitions", () => {
  expect(steps.ARRIVED?.[0]).toBe("ESTIMATE_PENDING");
  expect(steps.ESTIMATE_PENDING).toBeUndefined();
  expect(steps.ESTIMATE_APPROVED?.[0]).toBe("SERVICE_IN_PROGRESS");
  expect(steps.SERVICE_IN_PROGRESS?.[0]).toBe("COMPLETED");
  expect(steps.COMPLETED).toBeUndefined();
  expect(steps.REJECTED).toBeUndefined();
  expect(steps.CANCELLED).toBeUndefined();
});

it("reads onboarding services until the mechanic explicitly edits the catalog", () => {
  const data = { services: "Oil Change, General Repair", vehicles: "Bike, Car" };
  expect(catalog({ data, offers: null })).toHaveLength(2);
  expect(catalog({ data, offers: [] })).toEqual([]);
});

it("updates booking options when the customer switches vehicles", () => {
  const view = render(
    <ServiceChoice
      cars={[
        { id: "1", type: "Bike", registration: "BIKE" },
        { id: "2", type: "Car", registration: "CAR" },
      ]}
      options={[
        { name: "General Repair", types: ["Bike"] },
        { name: "AC Repair", types: ["Car"] },
      ]}
    />,
  );
  expect(view.queryByText("AC Repair")).toBeNull();
  fireEvent.change(view.getByLabelText("Vehicle"), { target: { value: "2" } });
  expect(view.queryByText("General Repair")).toBeNull();
  expect(view.getByLabelText("Service")).toHaveValue("AC Repair");
});
