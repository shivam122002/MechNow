"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useReady } from "../useReady";
import { Button } from "@/components/ui/button";
export function Action({
  action,
  mechanic = false,
  disabled = false,
  label,
  id,
  children,
  to,
}: {
  action: string;
  mechanic?: boolean;
  disabled?: boolean;
  label: string;
  id?: string;
  children?: ReactNode;
  to: string;
}) {
  const ready = useReady();
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      method="post"
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (action === "cancel" && !confirm("Cancel this service request?"))
          return;
        if (
          action === "remove" &&
          !confirm("Remove this vehicle from your garage?")
        )
          return;
        if (
          ["reject", "delete"].includes(action) &&
          !confirm(
            action === "reject"
              ? "Reject this request?"
              : "Remove this service?",
          )
        )
          return;
        const body = new FormData(e.currentTarget);
        body.set("action", action);
        if (id) body.set("id", id);
        setError("");
        setBusy(true);
        try {
          const res = await fetch(
            mechanic ? "/api/mechanic" : "/api/customer",
            { method: "POST", body },
          );
          if (res.ok) {
            router.replace(
              (mechanic ? "/mechanic/" : "/customer/") +
                to +
                "?saved=" +
                action,
            );
            router.refresh();
            setBusy(false);
            return;
          }
          setError((await res.json()).error);
          if (res.status === 409) router.refresh();
        } catch {
          setError("Could not save. Please try again.");
        }
        setBusy(false);
      }}
    >
      {children}
      {error && <p role="alert" aria-live="assertive">{error}</p>}
      <Button
        type="submit"
        disabled={disabled || !ready}
        variant={
          ["reject", "delete", "remove"].includes(action) ? "danger" : "primary"
        }
        loading={busy}
      >
        {label}
      </Button>
    </form>
  );
}
