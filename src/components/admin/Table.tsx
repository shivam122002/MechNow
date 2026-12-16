import Link from "next/link";
import { Card } from "@/components/ui/card";
import { columns, groups, list, type Query, type Row } from "@/server/admin";
const states = [
  "DRAFT",
  "PENDING_VERIFICATION",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
];
const filters: Record<string, string[]> = {
  applications: states,
  mechanics: states,
  customers: ["ACTIVE", "SUSPENDED", "UNVERIFIED"],
  bookings: Object.keys(groups),
  complaints: ["OPEN", "UNDER_REVIEW", "RESOLVED", "CLOSED"],
  reviews: ["VISIBLE", "REPORTED", "HIDDEN"],
  services: ["ACTIVE", "INACTIVE"],
};
export function Value({ k, v }: { k: string; v: string }) {
  if (v == null || v === "") return <>Not recorded</>;
  if (["registered", "submitted", "created", "completed"].includes(k))
    return (
      <>
        {new Date(v).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          dateStyle: "medium",
          timeStyle: "short",
        })}
      </>
    );
  if (k === "status")
    return (
      <span
        className={
          "inline-block rounded-lg px-2 py-1 text-xs font-bold " +
          (["SUSPENDED", "REJECTED", "HIDDEN", "CANCELLED"].includes(v)
            ? "bg-red-50 text-red-800"
            : [
                  "OPEN",
                  "PENDING_VERIFICATION",
                  "REPORTED",
                  "UNDER_REVIEW",
                ].includes(v)
              ? "bg-amber-50 text-amber-900"
              : "bg-brand-50 text-brand-700")
        }
      >
        {v.replaceAll("_", " ")}
      </span>
    );
  return <>{String(v)}</>;
}
export function Table({
  items,
  section,
  keys,
}: {
  items: Row[];
  section?: string;
  keys?: string[];
}) {
  if (!items.length)
    return <p className="p-6 text-center text-muted">No records found.</p>;
  const fields = keys || Object.keys(items[0]);
  return (
    <div className="overflow-x-auto">
      <table className="block w-full text-left lg:table">
        <thead className="hidden bg-canvas text-xs uppercase tracking-wide text-muted lg:table-header-group">
          <tr>
            {fields.map((k) => (
              <th key={k} className="px-4 py-3">
                {k}
              </th>
            ))}
            {section && <th className="px-4">Action</th>}
          </tr>
        </thead>
        <tbody className="block lg:table-row-group">
          {items.map((row, i) => (
            <tr
              key={row.id || i}
              className="block border-t border-line p-4 hover:bg-canvas lg:table-row"
            >
              {fields.map((k) => (
                <td
                  key={k}
                  className={
                    "flex justify-between gap-4 py-2 text-right lg:table-cell lg:min-w-28 lg:max-w-60 lg:px-4 lg:py-4 lg:text-left " +
                    ([
                      "status",
                      "registered",
                      "submitted",
                      "created",
                      "completed",
                    ].includes(k)
                      ? "whitespace-nowrap"
                      : "")
                  }
                >
                  <span className="shrink-0 capitalize text-muted md:hidden">
                    {k}
                  </span>
                  <span className="min-w-0" title={String(row[k] ?? "")}>
                    {["id", "target", "booking"].includes(k) ? (
                      String(row[k]).slice(0, 10) + "…"
                    ) : (
                      <Value k={k} v={row[k]} />
                    )}
                  </span>
                </td>
              ))}
              {section && (
                <td className="block py-2 lg:table-cell lg:px-4">
                  <Link
                    className="inline-flex min-h-10 items-center rounded-xl px-3 py-2 font-semibold text-brand-700 hover:bg-brand-50"
                    href={
                      "/admin/" + section + "?id=" + encodeURIComponent(row.id)
                    }
                  >
                    {section === "applications" ? "Review" : "View"}
                  </Link>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export async function Directory({ section, q }: { section: string; q: Query }) {
  const data = await list(section, q),
    page = Math.max(1, parseInt(q.page) || 1);
  const path = (n: number) =>
    "?" + new URLSearchParams({ ...q, page: String(n) });
  return (
    <Card className="overflow-hidden">
      <form className="grid items-end gap-3 border-b border-line bg-canvas/50 p-4 sm:grid-cols-2 xl:flex">
        <label className="flex-1">
          Search
          <input
            className="field"
            type="search"
            name="q"
            maxLength={100}
            defaultValue={q.q}
            placeholder={"Search " + section}
          />
        </label>
        {filters[section] && (
          <label>
            Status
            <select className="field" name="status" defaultValue={q.status}>
              <option value="">All statuses</option>
              {filters[section].map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Sort by
          <select
            className="field capitalize"
            name="sort"
            defaultValue={q.sort}
          >
            <option value="">Default</option>
            {columns[section].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Order
          <select className="field" name="order" defaultValue={q.order}>
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </label>
        <button className="h-11 rounded-xl bg-brand-600 px-6 font-semibold text-white hover:bg-brand-700">
          Apply
        </button>
        <Link className="p-3 text-brand-700" href={"/admin/" + section}>
          Reset
        </Link>
      </form>
      <Table
        items={data.slice(0, 12)}
        section={section}
        keys={columns[section]}
      />
      <div className="flex gap-5 border-t border-line p-4 font-semibold text-brand-700">
        <span className="mr-auto text-muted">Page {page}</span>
        {page > 1 && <Link href={path(page - 1)}>Previous</Link>}
        {data.length > 12 && <Link href={path(page + 1)}>Next</Link>}
      </div>
    </Card>
  );
}
