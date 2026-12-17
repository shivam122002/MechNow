import { fireEvent, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Form } from "@/components/admin/Form";

vi.mock("next/navigation", () => ({useRouter: () => ({})}));

it("keeps a declined suspension local and explains session revocation", () => {
  const request = vi.spyOn(globalThis, "fetch");
  const view = render(<Form entity="customers" action="SUSPEND" id="fixture" label="Suspend customer" />);
  try {
    fireEvent.change(view.getByLabelText("Reason"), {target:{value:"Investigating reports"}});
    fireEvent.click(view.getByRole("button", {name:"Suspend customer"}));
    expect(view.getByRole("heading", {name:"Suspend customer and revoke their sessions?"})).toBeTruthy();
    expect(view.getByText("This action will be recorded in the audit log.")).toBeTruthy();
    fireEvent.click(view.getByRole("button", {name:"Cancel"}));
    expect(request).not.toHaveBeenCalled();
  } finally {
    view.unmount();
    vi.restoreAllMocks();
  }
});
