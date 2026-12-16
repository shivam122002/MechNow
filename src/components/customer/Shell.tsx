"use client";
import { useRef, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Inbox,
  BriefcaseBusiness,
  CheckCheck,
  Clock,
  Wallet,
  User,
  ShieldCheck,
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
import { Fragment } from "react";
const workNav = [
  ["dashboard", "Dashboard", LayoutDashboard, "Overview"],
  ["requests", "New Requests", Inbox, "Work management"],
  ["active", "Active Jobs", BriefcaseBusiness],
  ["completed", "Completed Jobs", CheckCheck],
  ["services", "My Services", Wrench, "Business management"],
  ["area", "Service Area", MapPinned],
  ["availability", "Availability", Clock],
  ["earnings", "Earnings & transactions", Wallet, "Financials"],
  ["reviews", "Reviews & Ratings", Star, "Reputation"],
  ["profile", "My Profile", User, "Account"],
  ["verification", "Verification Status", ShieldCheck],
  ["settings", "Settings", Settings],
  ["help", "Help & Support", LifeBuoy],
] as const;
const customerNav = [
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
  mechanic,
  name,
  area,
  photo,
  children,
}: {
  section: string;
  mechanic?: { count: number; revisions: number };
  name: string;
  area: string;
  photo?: string;
  children: ReactNode;
}) {
  const nav = mechanic ? workNav : customerNav;
  const root = mechanic ? "/mechanic/" : "/customer/";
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
        {nav.map(([key, title, Icon], i) => (
          <Fragment key={key}>
            {mechanic && workNav[i]?.[3] && (
              <p className="px-3 pt-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted">
                {workNav[i][3]}
              </p>
            )}
            <Link
              key={key}
              href={root + key}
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
          </Fragment>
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
            {mechanic
              ? nav.find((x) => x[0] === section)?.[1]
              : "Welcome, " + name.split(" ")[0]}
          </p>
          <Link
            href={root + "profile"}
            className="flex items-center gap-1 text-sm text-muted"
          >
            {mechanic ? <ShieldCheck size={15} /> : <MapPin size={15} />}
            <span className="truncate">{area}</span>
          </Link>
        </div>
        <Link
          href={mechanic ? mechanic.revisions ? "/mechanic/active" : "/mechanic/requests" : "/customer/notifications"}
          aria-label={mechanic ? `${mechanic.revisions} estimate revisions, ${mechanic.count - mechanic.revisions} requests` : "Notifications"}
          className="p-3"
        >
          <Bell size={21} />
          {mechanic && mechanic.count > 0 && (
            <span className="absolute top-3 rounded-full bg-brand-600 px-1 text-xs text-white">
              {mechanic.count}
            </span>
          )}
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
          <div className="absolute right-0 top-12 z-30 grid min-w-48 gap-2 rounded-xl border border-line bg-white p-4 shadow-pop">
            <Link
              className="rounded-lg px-3 py-2 hover:bg-canvas"
              href={root + "profile"}
            >
              Profile Settings
            </Link>
            <span className="block w-full rounded-lg px-3 py-2 hover:bg-canvas">
              <Logout />
            </span>
          </div>
        </details>
      </header>
      <main className="mx-auto max-w-7xl space-y-6 break-words p-4 pb-32 sm:p-8 sm:pb-32 lg:pb-10">
        {children}
      </main>
      <nav
        aria-label="Quick navigation"
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-line bg-white lg:hidden"
      >
        {nav.slice(0, 4).map(([key, , Icon], i) => (
          <Link
            key={key}
            href={root + key}
            className={
              "flex flex-col items-center gap-1 py-3 text-xs " +
              (section === key ? "text-brand-700" : "text-muted")
            }
          >
            <Icon size={20} />
            {mechanic
              ? ["Home", "Requests", "Active", "Finished"][i]
              : ["Home", "Find", "Garage", "Bookings"][i]}
          </Link>
        ))}
      </nav>
    </div>
  );
}
