import { StatusBadge } from "@/components/ui/StatusBadge";
import { CopyId } from "./CopyId";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { columns, filters, list, type Query, type Row } from "@/server/admin";
import { pageNumber } from "@/server/queries";
export function caption(key:string){
  return key.replaceAll("_"," ").replace(/\b\w+/g,word=>word.toLowerCase()==="id"?"ID":word[0].toUpperCase()+word.slice(1).toLowerCase());
}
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
  if (k === "status") return <StatusBadge status={v}/>;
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
    <div className="overflow-x-auto overscroll-x-contain">
      <table className="block w-full text-left lg:table lg:text-xs xl:text-sm">
        <thead className="hidden bg-canvas text-xs uppercase tracking-wide text-muted lg:table-header-group">
          <tr>
            {fields.map((k) => (
              <th key={k} className="px-2 py-3 text-left [overflow-wrap:normal]">
                {caption(k)}
              </th>
            ))}
            {section && <th className="sticky right-0 bg-canvas px-2 whitespace-nowrap">Action</th>}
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
                  key={caption(k)}
                  className={
                    "flex justify-between gap-4 py-2 text-right lg:table-cell lg:min-w-20 lg:max-w-60 lg:px-2 xl:px-3 lg:py-4 lg:text-left " +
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
                  <span className="shrink-0 capitalize text-muted lg:hidden">
                    {caption(k)}
                  </span>
                  <span className="min-w-0 [overflow-wrap:anywhere] max-lg:whitespace-normal" title={String(row[k] ?? "")}>
                    {["id", "target", "booking"].includes(k) ? (
                      row[k]?<CopyId value={String(row[k])}/>:"Not recorded"
                    ) : (
                      <Value k={k} v={row[k]} />
                    )}
                  </span>
                </td>
              ))}
              {section && (
                <td className="block bg-white py-2 whitespace-nowrap lg:sticky lg:right-0 lg:table-cell lg:px-2">
                  <Link
                    className="inline-flex min-h-10 whitespace-nowrap items-center rounded-xl px-3 py-2 font-semibold text-brand-700 hover:bg-brand-50"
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
    page = pageNumber(q.page);
  const path = (n: number) =>
    "?" + new URLSearchParams({ ...q, page: String(n) });
  return (
    <Card className="overflow-hidden">
      <form className="grid items-end gap-3 border-b border-line bg-canvas/50 p-4 sm:grid-cols-2 xl:flex xl:flex-wrap">
        <label className="min-w-40 flex-1">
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
                  {caption(s)}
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
              <option key={k} value={k}>{caption(k)}</option>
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
