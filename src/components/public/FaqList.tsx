export function FaqList({ items }: { items: [string, string][] }) {
  return (
    <div className="space-y-3">
      {items.map(([question, answer]) => (
        <details key={question} className="rounded-2xl border border-line bg-white">
          <summary className="cursor-pointer rounded-2xl p-4 font-semibold marker:text-brand-700">
            {question}
          </summary>
          <p className="px-4 pb-4 text-sm leading-relaxed text-slate-700">{answer}</p>
        </details>
      ))}
    </div>
  );
}
