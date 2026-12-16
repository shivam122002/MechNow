"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useReady } from "@/components/useReady";
export function Form({
  entity,
  id = "",
  action,
  label,
  children,
}: {
  entity: string;
  id?: string;
  action?: string;
  label: string;
  children?: ReactNode;
}) {
  const ready = useReady(),
    router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      method="post"
      className="grid min-w-0 gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const body = new FormData(e.currentTarget);
        body.set("id", id);
        body.set("entity", entity);
        if (action) body.set("action", action);
        const decision = body.get("decision");
        const operation = decision === "DRAFT" ? "Request additional information"
          : decision === "APPROVED" && body.get("expectedState") === "SUSPENDED" ? "Reactivate mechanic"
          : decision === "SUSPENDED" ? "Suspend mechanic and take them offline"
          : decision === "REJECTED" ? "Reject application"
          : decision === "APPROVED" ? "Approve application"
          : decision === "UNDER_REVIEW" ? "Start application review"
          : action === "SUSPEND" ? "Suspend customer and revoke their sessions"
          : label;
        if (!confirm(operation + "? This will be recorded in the audit log.")) return;
        setError("");
        setBusy(true);
        try {
          const res = await fetch(
            entity === "applications" ? "/api/profile" : "/api/admin",
            { method: "POST", body },
          );
          const data = await res.json();
          if (!res.ok) {
            setError(data.error);
            return;
          }
          router.replace(
            "/admin/" +
              entity +
              "?id=" +
              encodeURIComponent(data.target || id) +
              "&saved=1",
          );
          router.refresh();
        } catch {
          setError("Could not save. Refresh and try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      <label>
        {entity === "complaints"
          ? action === "OPEN"
            ? "Complaint description"
            : action === "RESOLVED"
              ? "Resolution notes"
              : "Investigation notes"
          : "Reason"}
        <textarea
          className="field"
          name="note"
          required
          minLength={3}
          maxLength={500}
        />
      </label>
      {error && <p role="alert" aria-live="assertive">{error}</p>}
      <Button disabled={!ready} loading={busy} type="submit">
        {label}
      </Button>
    </form>
  );
}
