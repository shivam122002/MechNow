"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { useReady } from "../useReady";
import { Button } from "@/components/ui/button";
export function Action({
  action,
  vehicle,
  mechanic = false,
  disabled = false,
  label,
  id,
  children,
  to,
}: {
  action: string;
  vehicle?:string;
  mechanic?: boolean;
  disabled?: boolean;
  label: string;
  id?: string;
  children?: ReactNode;
  to: string;
}) {
  const dialog=useRef<HTMLDialogElement>(null);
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
        if(action==="remove"){
          if(!dialog.current?.open){dialog.current?.showModal();return;}
          dialog.current.close();
        }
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
      {action==="remove" && <dialog ref={dialog} aria-label="Remove vehicle" className="m-auto w-[90vw] max-w-sm rounded-2xl bg-white p-6 shadow-pop backdrop:bg-slate-950/50">
        <h2 className="text-xl font-bold">Remove vehicle?</h2>
        <p className="my-4">Remove {vehicle} from your garage? This cannot be undone.</p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={()=>dialog.current?.close()}>Cancel</Button>
          <Button type="submit" variant="danger">Remove vehicle</Button>
        </div>
      </dialog>}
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
