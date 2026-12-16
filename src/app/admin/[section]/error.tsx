"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="panel">
      <p role="alert">Unable to load administration records.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
