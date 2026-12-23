import { Wrench } from "lucide-react";
import Link from "next/link";

export function SiteHeader({ signedIn = false, homeHref = "/" }: { signedIn?: boolean; homeHref?: string } = {}) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link
          href={homeHref}
          className="flex items-center gap-2 text-base sm:text-lg font-extrabold"
        >
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">
            <Wrench className="h-4 w-4" />
          </span>
          MechNow
        </Link>
        <nav
          className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
          aria-label="Main"
        >
          <Link href="/find-mechanic" className="hover:text-ink">
            Find a mechanic
          </Link>
          <Link href="/services" className="hover:text-ink">
            Services
          </Link>
          <Link href="/#why" className="hover:text-ink">
            Why MechNow
          </Link>
          <Link href="/faq" className="hover:text-ink">
            FAQ
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <details className="relative md:hidden">
            <summary className="p-2 text-sm">Menu</summary>
            <nav className="absolute right-0 top-[calc(100%+0.5rem)] z-50 grid w-52 gap-1 rounded-2xl border border-line bg-white p-3 shadow-pop">
              <Link href="/find-mechanic">Find a mechanic</Link>
              <Link href="/services">Services</Link>
              <Link href="/mechanic/register">Become a mechanic</Link>
              <Link href="/faq">FAQ</Link>
            </nav>
          </details>
          {signedIn ? <Link href={homeHref === "/" ? "/dashboard" : homeHref} className="text-sm font-semibold text-brand-700">Dashboard</Link> : <>
          <Link href="/login" className="text-sm">
            Log in
          </Link>
          <Link
            href="/register"
            className="rounded-xl bg-brand-600 px-3 py-2 text-sm font-semibold text-white"
          >
            Sign up
          </Link>
          </>}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <p className="text-lg font-extrabold">MechNow</p>
          <p className="mt-2 max-w-sm text-sm text-muted">
            Vehicle trouble? Your mechanic is just a tap away. Verified nearby
            mechanics for roadside assistance.
          </p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">Product</p>
          <Link
            className="block text-muted hover:text-ink"
            href="/find-mechanic"
          >
            Find a mechanic
          </Link>
          <Link className="block text-muted hover:text-ink" href="/services">
            Services
          </Link>
          <Link
            className="block text-muted hover:text-ink"
            href="/mechanic/register"
          >
            Become a mechanic
          </Link>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-semibold">Company</p>
          <Link className="block text-muted hover:text-ink" href="/#why">
            About
          </Link>
          <Link className="block text-muted hover:text-ink" href="/faq">
            FAQ
          </Link>
        </div>
      </div>
      <p className="border-t border-line py-4 text-center text-xs text-muted">
        © {new Date().getFullYear()} MechNow · Map data © OpenStreetMap
        contributors
      </p>
    </footer>
  );
}
