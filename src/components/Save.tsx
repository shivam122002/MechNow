"use client";
import { useState, type FormEvent, type ReactNode } from "react";
import { useReady } from "./useReady";
import { Button } from "@/components/ui/button";
export function Save({
  children,
  label,
  back = false,
}: {
  children: ReactNode;
  label: string;
  back?: boolean;
}) {
  const ready = useReady();
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = new FormData(
      e.currentTarget,
      (e.nativeEvent as SubmitEvent).submitter,
    );
    setBusy(true);
    try {
      const response = await fetch("/api/profile", { method: "POST", body });
      if (response.ok) {
        window.location.reload();
        return;
      }
      setMessage((await response.json()).error);
    } catch {
      setMessage("Could not save. Try again.");
    }
    setBusy(false);
  }
  return (
    <form method="post" className="grid gap-4" onSubmit={submit}>
      {children}
      {message && <p role="alert" aria-live="assertive">{message}</p>}
      <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row-reverse">
      <Button className="sm:flex-1" type="submit" disabled={!ready} loading={busy}>
        {label}
      </Button>
      {back && (
        <Button
          type="submit"
          className="sm:min-w-28"
          name="back"
          value="1"
          formNoValidate
          variant="outline"
          disabled={busy || !ready}
        >
          Back
        </Button>
      )}
      </div>
    </form>
  );
}
