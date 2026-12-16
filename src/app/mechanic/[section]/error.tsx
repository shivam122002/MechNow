"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="panel">
      <p role="alert">Could not load your workspace.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
