"use client";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useReady } from "@/components/useReady";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
export function Form({
  entity,
  active,
  id = "",
  action,
  label,
  children,
}: {
  entity: string;
  active?:boolean;
  id?: string;
  action?: string;
  label: string;
  children?: ReactNode;
}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const formRef=useRef<HTMLFormElement>(null);
  const ready = useReady(),
    router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [confirmOpen, setConfirmOpen] = useState(false),
    [confirmed, setConfirmed] = useState(false),
    [operationLabel, setOperationLabel] = useState("");
  return (
    <form ref={formRef}
      method="post"
      className="grid min-w-0 gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const body = new FormData(e.currentTarget);
        body.set("id", id);
        body.set("entity", entity);
        if (action) body.set("action", action);
        const decision = body.get("decision");
        const deactivate=active && entity==="services" && !body.has("active");
        if(deactivate && !dialog.current?.open){dialog.current?.showModal();return}
        if(deactivate)dialog.current?.close();
        const operation = decision === "DRAFT" ? "Request additional information"
          : decision === "APPROVED" && body.get("expectedState") === "SUSPENDED" ? "Reactivate mechanic"
          : decision === "SUSPENDED" ? "Suspend mechanic and take them offline"
          : decision === "REJECTED" ? "Reject application"
          : decision === "APPROVED" ? "Approve application"
          : decision === "UNDER_REVIEW" ? "Start application review"
          : action === "SUSPEND" ? "Suspend customer and revoke their sessions"
          : label;
        if (!deactivate && !confirmed) {
          setOperationLabel(operation);
          setConfirmOpen(true);
          return;
        }
        if (confirmed) setConfirmed(false);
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
      <ConfirmDialog open={confirmOpen} title={`${operationLabel}?`} description="This action will be recorded in the audit log." danger={/reject|suspend|deactivat|delete/i.test(operationLabel)} onCancel={()=>setConfirmOpen(false)} onConfirm={()=>{setConfirmed(true);setConfirmOpen(false);requestAnimationFrame(()=>formRef.current?.requestSubmit())}} />
      {active && <dialog ref={dialog} className="m-auto w-[90vw] max-w-md rounded-2xl p-6 backdrop:bg-slate-950/50" aria-labelledby="deactivate-heading" aria-describedby="deactivate-effect">
        <TriangleAlert className="text-amber-500"/>
        <h2 className="my-3 text-xl font-bold" id="deactivate-heading">Deactivate category?</h2>
        <p id="deactivate-effect">This category will disappear from new service searches. Your reason will be recorded in the audit log.</p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <Button variant="outline" onClick={()=>dialog.current?.close()}>Cancel</Button>
          <Button type="submit" variant="danger">Deactivate Category</Button>
        </div>
      </dialog>}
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
