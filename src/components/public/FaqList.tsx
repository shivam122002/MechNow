"use client";
import { useState } from "react";

export function FaqList({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="space-y-3">
      {items.map(([question, answer], index) => {
        const expanded = open === index;
        return (
          <div
            key={question}
            className="rounded-2xl border border-line bg-white"
          >
            <button
              type="button"
              className="flex w-full items-center justify-between gap-4 p-4 text-left font-semibold"
              aria-expanded={expanded}
              aria-controls={"faq-answer-" + index}
              onClick={() => setOpen(expanded ? null : index)}
            >
              {question}
              <span aria-hidden>{expanded ? "−" : "+"}</span>
            </button>
            {expanded && (
              <p
                id={"faq-answer-" + index}
                className="px-4 pb-4 text-sm text-muted"
              >
                {answer}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
