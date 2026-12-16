"use client";
import { useRef, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard,
  MapPinned,
  Car,
  CalendarDays,
  History,
  Star,
  Bell,
  Settings,
  LifeBuoy,
  LogOut,
  Wrench,
  MapPin,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";
import { Logout } from "@/components/Logout";
const nav = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["find", "Find a Mechanic", MapPinned],
  ["vehicles", "My Vehicles", Car],
  ["bookings", "My Bookings", CalendarDays],
  ["history", "Service History", History],
  ["reviews", "My Reviews", Star],
  ["notifications", "Notifications", Bell],
  ["profile", "Profile Settings", Settings],
  ["help", "Help & Support", LifeBuoy],
] as const;
export function Shell({
  section,
  name,
  area,
  photo,
  children,
}: {
  section: string;
  name: string;
  area: string;
  photo?: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sidebar = (
    <div className="flex h-full flex-col gap-6 overflow-auto bg-white p-4">
      <Link
        href="/"
        className="flex items-center gap-2 px-2 py-2 text-xl font-extrabold"
      >
        <Wrench className="rounded-lg bg-brand-600 p-2 text-white" size={36} />
        MechNow
      </Link>
      <nav className="grid gap-1">
        {nav.map(([key, title, Icon]) => (
          <Link
            key={key}
            href={"/customer/" + key}
            onClick={() => dialog.current?.close()}
            aria-current={section === key ? "page" : undefined}
            className={
              "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium " +
              (section === key
                ? "bg-brand-50 text-brand-700"
                : "text-muted hover:bg-canvas")
            }
          >
            <Icon size={19} />
            {title}
          </Link>
        ))}
      </nav>
      <div className="mt-auto flex items-center gap-3 border-t border-line p-3">
        <LogOut size={18} />
        <Logout />
      </div>
    </div>
  );
  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line lg:block">
        {sidebar}
      </aside>
      <dialog
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 backdrop:bg-ink/40"
        ref={dialog}
      >
        <button
          aria-label="Close menu"
          onClick={() => dialog.current?.close()}
          className="absolute right-3 top-5 p-2"
        >
          <X />
        </button>
        {sidebar}
      </dialog>
      <header className="sticky top-0 z-20 flex h-20 items-center gap-2 border-b border-line bg-white px-3 sm:gap-5 sm:px-8">
        <button
          className="p-2 lg:hidden"
          aria-label="Open menu"
          onClick={() => dialog.current?.showModal()}
        >
          <Menu />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold sm:text-lg">
            Welcome, {name.split(" ")[0]}
          </p>
          <Link
            href="/customer/profile"
            className="flex items-center gap-1 text-sm text-muted"
          >
            <MapPin size={15} />
            <span className="truncate">{area}</span>
          </Link>
        </div>
        <Link
          href="/customer/notifications"
          aria-label="Notifications"
          className="p-3"
        >
          <Bell size={21} />
        </Link>
        <details className="relative">
          <summary className="flex items-center gap-2">
            <span className="grid size-10 place-items-center overflow-hidden rounded-full bg-brand-50 font-bold text-brand-700">
              {photo ? (
                <Image src={photo} alt="" width={40} height={40} unoptimized />
              ) : (
                name[0]
              )}
            </span>
            <span className="sr-only">Account menu</span>
            <ChevronDown size={16} />
          </summary>
          <div className="absolute right-0 top-12 grid w-48 gap-4 rounded-xl bg-white p-5 shadow-pop">
            <Link href="/customer/profile">Profile Settings</Link>
            <Logout />
          </div>
        </details>
      </header>
      <main className="mx-auto max-w-7xl space-y-6 break-words p-4 pb-24 sm:p-8 sm:pb-24 lg:pb-10">
        {children}
      </main>
      <nav
        aria-label="Quick navigation"
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-line bg-white lg:hidden"
      >
        {nav.slice(0, 4).map(([key, , Icon], i) => (
          <Link
            key={key}
            href={"/customer/" + key}
            className={
              "flex flex-col items-center gap-1 py-3 text-xs " +
              (section === key ? "text-brand-700" : "text-muted")
            }
          >
            <Icon size={20} />
            {["Home", "Find", "Garage", "Bookings"][i]}
          </Link>
        ))}
      </nav>
    </div>
  );
}
