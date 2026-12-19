"use client";
import { usePopover } from "../usePopover";
import Link from "next/link";
import { Fragment, useRef, type ReactNode } from "react";
import {
  LayoutDashboard,
  Users,
  Wrench,
  ShieldCheck,
  CalendarDays,
  Layers,
  MessagesSquare,
  Star,
  ChartColumn,
  UserCog,
  Settings,
  History,
  Menu,
  Bell,
  ChevronDown,
  X,
  LogOut,
} from "lucide-react";
import { Logout } from "@/components/Logout";
const nav = [
  ["dashboard", "Dashboard", LayoutDashboard, "Overview"],
  ["customers", "Customers", Users, "User management"],
  ["mechanics", "Mechanics", Wrench],
  ["applications", "Mechanic Applications", ShieldCheck, "Verification"],
  ["bookings", "Bookings", CalendarDays, "Marketplace"],
  ["services", "Services", Layers],
  ["complaints", "Complaints & Disputes", MessagesSquare, "Support"],
  ["reviews", "Reviews & Ratings", Star, "Reputation"],
  ["reports", "Reports", ChartColumn, "Analytics"],
  ["admins", "Admin Users", UserCog, "Administration"],
  ["settings", "Settings", Settings],
  ["audit", "Audit Logs", History],
] as const;
export function AdminShell({
  section,
  name,
  count,
  children,
}: {
  section: string;
  name: string;
  count: number|null;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const account=usePopover<HTMLDetailsElement>();
  const sidebar = (
    <div className="flex h-full min-h-0 flex-col gap-2 bg-white p-4">
      <Link
        href="/admin/dashboard"
        className="flex items-center gap-2 p-2 text-xl font-extrabold"
      >
        <Wrench className="rounded-xl bg-brand-600 p-2 text-white" size={38} />
        MechNow
      </Link>
      <nav aria-label="Administration" className="min-h-0 flex-1 overflow-y-auto">
        {nav.map(([key, label, Icon, group]) => (
          <Fragment key={key}>
            {group && (
              <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-widest text-muted">
                {group}
              </p>
            )}
            <Link
              href={"/admin/" + key}
              onClick={() => dialog.current?.close()}
              aria-current={section === key ? "page" : undefined}
              className={
                "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium " +
                (section === key
                  ? "bg-brand-50 text-brand-700"
                  : "text-muted hover:bg-canvas")
              }
            >
              <Icon size={18} />
              {label}
            </Link>
          </Fragment>
        ))}
      </nav>
      <div className="mt-auto flex items-center gap-3 border-t border-line p-3 text-sm">
        <LogOut size={18} />
        <Logout />
      </div>
    </div>
  );
  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden h-dvh w-64 border-r border-line lg:flex lg:flex-col">
        {sidebar}
      </aside>
      <dialog
        id="admin-mobile-menu"
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Administration navigation"
        aria-labelledby="admin-mobile-menu-title"
        aria-describedby="admin-mobile-menu-description"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 backdrop:bg-ink/40"
      >
        <h2 id="admin-mobile-menu-title" className="sr-only">
          Administration navigation
        </h2>
        <p id="admin-mobile-menu-description" className="sr-only">
          Use these links to navigate the admin portal.
        </p>
        <button
          aria-label="Close menu"
          className="absolute right-4 top-6 p-2"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {sidebar}
      </dialog>
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-white px-3 py-4 sm:gap-5 sm:px-8">
        <button
          aria-label="Open menu"
          aria-expanded={false}
          aria-controls="admin-mobile-menu"
          className="p-2 lg:hidden"
          onClick={() => dialog.current?.showModal()}
        >
          <Menu />
        </button>
        <div className="min-w-0 flex-1">
          <Link
            href="/admin/dashboard"
            className="text-xs font-medium text-muted"
          >
            Administration /
          </Link>
          <h1 className="truncate font-bold sm:text-lg">
            {nav.find((n) => n[0] === section)?.[1]}
          </h1>
        </div>
        <Link
          href="/admin/dashboard#alerts"
          aria-label={count===null?"Operational alert count unavailable":count + " operational alerts"}
          title={count===null?"Operational alert count unavailable":count + " operational alerts"}
          className="relative p-3"
        >
          <Bell size={20} />
          {count !== null && count > 0 && (
            <span className="absolute right-0 top-0 rounded-full bg-brand-600 px-1 text-xs text-white">
              {count}
            </span>
          )}
        </Link>
        <details ref={account} className="relative">
          <summary aria-label="Account menu" className="flex items-center gap-2">
            <span className="grid size-10 place-items-center rounded-full bg-brand-50 font-bold text-brand-700">
              {name[0]}
            </span>
            <span className="hidden max-w-40 truncate text-sm font-semibold sm:block">
              {name}
            </span>
            <ChevronDown size={16} />
          </summary>
          <div className="absolute right-0 top-12 z-30 grid min-w-48 gap-2 rounded-xl border border-line bg-white p-4 shadow-pop">
            <Link
              className="rounded-lg px-3 py-2 hover:bg-canvas"
              href="/admin/settings"
            >
              Account settings
            </Link>
            <span className="block w-full rounded-lg px-3 py-2 hover:bg-canvas">
              <Logout />
            </span>
          </div>
        </details>
      </header>
      <main className="mx-auto max-w-[1500px] space-y-6 p-4 pb-24 text-sm [overflow-wrap:anywhere] sm:p-8 lg:pb-8">
        {children}
      </main>
    </div>
  );
}
