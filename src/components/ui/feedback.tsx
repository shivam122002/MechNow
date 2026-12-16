import type { ReactNode } from "react";

type Tone = "success" | "error" | "warning" | "info";

export function Feedback({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <p
      className={"feedback feedback-" + tone}
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
    >
      {children}
    </p>
  );
}
