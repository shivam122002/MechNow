"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
export function Action({
  action,
  label,
  id,
  children,
  to,
}: {
  action: string;
  label: string;
  id?: string;
  children?: ReactNode;
  to: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (action === "cancel" && !confirm("Cancel this service request?")) return;
        if (
          action === "remove" &&
          !confirm("Remove this vehicle from your garage?")
        )
          return;
        const body = new FormData(e.currentTarget);
        body.set("action", action);
        if (id) body.set("id", id);
        setBusy(true);
        try {
          const res = await fetch("/api/customer", { method: "POST", body });
          if (res.ok) {
            router.replace("/customer/" + to + "?saved=" + action);
            router.refresh();
            setBusy(false);
            return;
          }
          setError((await res.json()).error);
        } catch {
          setError("Could not save. Please try again.");
        }
        setBusy(false);
      }}
    >
      {children}
      {error && <p role="alert">{error}</p>}
      <Button
        type="submit"
        variant={action === "remove" ? "danger" : "primary"}
        loading={busy}
      >
        {label}
      </Button>
    </form>
  );
}
