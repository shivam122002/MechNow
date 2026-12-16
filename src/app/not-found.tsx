import Link from "next/link";
import { SearchX, Wrench } from "lucide-react";

export default function NotFound() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-4 py-16">
      <div className="panel w-full text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
          <SearchX />
        </span>
        <p className="mt-5 text-sm font-semibold text-brand-700">
          404 · Page not found
        </p>
        <h1 className="mt-2 text-2xl font-bold">
          This road does not lead anywhere.
        </h1>
        <p className="mt-2">
          The page may have moved or the link may be incomplete.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white"
            href="/"
          >
            Back to MechNow
          </Link>
          <Link
            className="rounded-xl border border-line px-5 py-3 font-semibold text-ink"
            href="/find-mechanic"
          >
            <Wrench className="mr-2 inline size-4" />
            Find a mechanic
          </Link>
        </div>
      </div>
    </main>
  );
}
