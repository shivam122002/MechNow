import { fireEvent, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Form } from "@/components/admin/Form";

vi.mock("next/navigation", () => ({useRouter: () => ({})}));

it("keeps a declined suspension local and explains session revocation", () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const request = vi.spyOn(globalThis, "fetch");
  const view = render(<Form entity="customers" action="SUSPEND" id="fixture" label="Suspend customer" />);
  try {
    fireEvent.change(view.getByLabelText("Reason"), {target:{value:"Investigating reports"}});
    fireEvent.click(view.getByRole("button", {name:"Suspend customer"}));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("revoke their sessions"));
    expect(request).not.toHaveBeenCalled();
  } finally {
    view.unmount();
    vi.restoreAllMocks();
  }
});
