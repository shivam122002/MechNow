import { notFound } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { categories } from "@/lib/catalog";
import { record, related, type Row } from "@/server/admin";
import { Table, Value } from "./Table";
import { Form } from "./Form";
export function Service({ row }: { row?: Row }) {
  return (
    <Form entity="services" action="SAVE" id={row?.id} label="Save category">
      <label>
        Service name
        <input
          name="name"
          required
          minLength={2}
          maxLength={80}
          className="field"
          defaultValue={row?.name}
        />
      </label>
      <label>
        Description
        <textarea
          className="field"
          name="description"
          maxLength={500}
          defaultValue={row?.description}
        />
      </label>
      <fieldset>
        <legend>Supported vehicles</legend>
        {categories.map((t) => (
          <label key={t} className="inline-flex items-center gap-2 py-3 pr-4">
            <input
              name="types"
              type="checkbox"
              value={t}
              defaultChecked={row ? row.vehicles.split(", ").includes(t) : true}
            />
            {t}
          </label>
        ))}
      </fieldset>
      <label>
        <input
          type="checkbox"
          name="active"
          value="yes"
          defaultChecked={!row || row.status === "ACTIVE"}
        />{" "}
        Active
      </label>
    </Form>
  );
}
function Controls({ section, row: r }: { section: string; row: Row }) {
  const { id, status } = r;
  if (section === "services") return <Service row={r} />;
  if (section === "customers")
    return (
      <Form
        entity={section}
        id={id}
        action={status === "SUSPENDED" ? "REACTIVATE" : "SUSPEND"}
        label={
          status === "SUSPENDED" ? "Reactivate customer" : "Suspend customer"
        }
      />
    );
  if (section === "bookings")
    return (
      <Form entity="complaints" action="OPEN" id={id} label="Open complaint">
        <label>
          Evidence · PNG, JPEG or PDF up to 1 MB
          <input
            className="field"
            name="evidence"
            type="file"
            accept="image/jpeg,image/png,application/pdf"
          />
        </label>
      </Form>
    );
  if (section === "complaints") {
    const next = (
      {
        OPEN: "UNDER_REVIEW",
        UNDER_REVIEW: "RESOLVED",
        RESOLVED: "CLOSED",
      } as Record<string, string>
    )[status];
    return next ? (
      <Form
        entity={section}
        id={id}
        action={next}
        label={"Mark " + next.replaceAll("_", " ").toLowerCase()}
      >
        <p>Saving this step assigns the case to you.</p>
      </Form>
    ) : (
      <p>This case is closed.</p>
    );
  }
  if (section === "reviews")
    return (
      <Form entity="reviews" id={id} label="Record moderation">
        <label>
          Moderation
          <select name="action" className="field">
            {["REPORTED", "HIDDEN", "VISIBLE"]
              .filter((s) => s !== status)
              .map((s) => (
                <option key={s}>{s}</option>
              ))}
          </select>
        </label>
      </Form>
    );
  if (["mechanics", "applications"].includes(section)) {
    const options =
      status === "APPROVED"
        ? ["SUSPENDED"]
        : status === "SUSPENDED"
          ? ["APPROVED"]
          : status === "DRAFT" || status === "REJECTED"
            ? []
            : [
                ...(status === "PENDING_VERIFICATION" ? ["UNDER_REVIEW"] : []),
                "APPROVED",
                "REJECTED",
                "DRAFT",
              ];
    return options.length ? (
      <Form entity="applications" id={id} label="Record decision">
        <label>
          Decision
          <select name="decision" className="field">
            {options.map((s) => (
              <option value={s} key={s}>
                {s === "DRAFT"
                  ? "Request additional information"
                  : s === "APPROVED" && status === "SUSPENDED"
                    ? "Reactivate"
                    : s.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
      </Form>
    ) : (
      <p>Awaiting submission from the mechanic.</p>
    );
  }
  return <p>Read-only record</p>;
}
export async function Detail({ section, id }: { section: string; id: string }) {
  const row = await record(section, id);
  if (!row) notFound();
  const { history, jobs, cars, ratings } = await related(section, id);
  return (
    <>
      <Link className="font-semibold text-brand-700" href={"/admin/" + section}>
        ← Back to {section}
      </Link>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="min-w-0 p-5">
          <h2 className="mb-5 text-xl font-bold">
            {row.name || row.service || row.action || "Record details"}
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            {Object.entries(row)
              .filter(([k]) => !k.endsWith("_file"))
              .map(([k, v]) => (
                <div key={k}>
                  <dt className="mb-1 capitalize text-muted">
                    {k === "id" && section === "reviews" ? "Booking" : k}
                  </dt>
                  <dd className="font-semibold">
                    <Value k={k} v={v} />
                  </dd>
                </div>
              ))}
          </dl>
          {Object.keys(row).some((k) => k.endsWith("_file")) && (
            <div className="mt-5 grid gap-2 rounded-2xl border border-line bg-canvas p-4">
              <h3 className="font-semibold">Private documents</h3>
              {Object.entries(row).map(([k, v]) =>
                k.endsWith("_file") && v ? (
                  <a
                    key={k}
                    className="inline-flex min-h-10 items-center rounded-xl bg-white px-3 py-2 font-semibold text-brand-700 shadow-sm hover:bg-brand-50"
                    href={"/api/admin?" + new URLSearchParams({ id, key: v })}
                  >
                    Download {v} document
                  </a>
                ) : null,
              )}
              {!Object.entries(row).some(
                ([k, v]) => k.endsWith("_file") && v,
              ) && "No uploads."}
            </div>
          )}
        </Card>
        <Card className="min-w-0 space-y-4 p-5">
          <h2 className="text-lg font-bold">Management</h2>
          <Controls key={String(row.status)} section={section} row={row} />
        </Card>
      </div>
      {section === "customers" && (
        <Card>
          <h2 className="p-4 font-bold">Registered vehicles</h2>
          <Table items={cars} />
        </Card>
      )}
      {["customers", "mechanics", "applications"].includes(section) && (
        <Card>
          <h2 className="p-4 font-bold">Recent bookings</h2>
          <Table
            items={jobs}
            section="bookings"
            keys={["service", "vehicle", "created", "status"]}
          />
        </Card>
      )}
      {["mechanics", "applications"].includes(section) && (
        <Card>
          <h2 className="p-4 font-bold">Recent ratings</h2>
          <Table items={ratings} />
        </Card>
      )}
      <Card className="overflow-hidden">
        <h2 className="border-b border-line bg-canvas p-4 font-bold">
          Action history
        </h2>
        <Table items={history} />
      </Card>
    </>
  );
}
