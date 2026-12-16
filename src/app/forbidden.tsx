import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function Forbidden() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-4 py-16">
      <div className="panel w-full text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-amber-50 text-amber-700">
          <ShieldAlert />
        </span>
        <p className="mt-5 text-sm font-semibold text-amber-700">
          403 · Access restricted
        </p>
        <h1 className="mt-2 text-2xl font-bold">
          You do not have access to this area.
        </h1>
        <p className="mt-2">
          Sign in with an authorized account or return to the main site.
        </p>
        <Link
          className="mt-6 inline-flex rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white"
          href="/"
        >
          Back to MechNow
        </Link>
      </div>
    </main>
  );
}
