import { sql, type SQL } from "drizzle-orm";
import { getDatabase } from "@/db";
import { pageNumber } from "./queries";
export type Row = Record<string, string>;
export type Query = Record<string, string>;
export async function rows(query: SQL) {
  return (await getDatabase().execute<Row>(query)).rows;
}
const people = sql`select u.id,u.name,u.email,u.mobile as phone,u.created_at as registered,p.data->>'location' as location,p.data->>'address' as address`;
const mechanic = sql`${people},p.data->>'business' business,p.data->>'type' "business type",p.data->>'detail' details,p.data->>'years' experience,p.data->>'specialization' specialization,p.data->>'services' services,p.data->>'vehicles' vehicles,p.submitted,coalesce(p.state::text,'DRAFT') status,case when p.online then 'Online' else 'Offline' end availability,p.note,
case when p.files ? 'identity' then 'identity' end identity_file,case when p.files ? 'support' then 'support' end support_file,case when p.files ? 'photo' then 'photo' end photo_file
 from auth_user u left join profiles p on p.id=u.id where u.role='MECHANIC'`;
const job = sql`select b.id,c.name customer,m.name mechanic,b.business,b.service,b.registration vehicle,b.vehicle_label model,b.created,b.status::text status,b.problem,b.address,b.estimate,b.scope,b.completed from bookings b join auth_user c on b.owner=c.id join auth_user m on b.mechanic=m.id`;
const queries: Record<string, SQL> = {
  applications: mechanic,
  mechanics: mechanic,
  customers: sql`${people},case when r.suspended then 'SUSPENDED' when u.email_verified then 'ACTIVE' else 'UNVERIFIED' end status from auth_user u left join profiles p on p.id=u.id left join restrictions r on r.id=u.id where role='CUSTOMER'`,
  admins: sql`select id,name,email,created_at registered,role status from auth_user where role='ADMIN'`,
  bookings: job,
  services: sql`select id,name,description,array_to_string(types,', ') vehicles,case when active then 'ACTIVE' else 'INACTIVE' end status from service_categories`,
  complaints: sql`select d.id,b.id booking,c.name customer,m.name mechanic,d.description,a.name assigned,d.created,d.status,d.resolution,case when d.evidence is not null then 'evidence' end evidence_file from complaints d join bookings b on d.booking=b.id join auth_user c on b.owner=c.id join auth_user m on b.mechanic=m.id join auth_user a on a.id=d.assigned`,
  reviews: sql`select r.booking id,c.name customer,m.name mechanic,r.rating,r.comment,r.submitted,r.moderation status from reviews r join bookings b on b.id=r.booking join auth_user c on c.id=b.owner join auth_user m on m.id=b.mechanic`,
  audit: sql`select a.id,u.name actor,u.email,a.action,a.entity,a.target,a.created,a.note from admin_audit a join auth_user u on u.id=a.actor`,
};
export const active = [
  "ACCEPTED",
  "ON_THE_WAY",
  "ARRIVED",
  "ESTIMATE_PENDING",
  "ESTIMATE_APPROVED",
  "SERVICE_IN_PROGRESS",
];
const done = ["COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"];
export const groups: Record<string, string[]> = {
  Active: active,
  Pending: ["REQUESTED", "SEARCHING_MECHANIC", "MECHANIC_ASSIGNED"],
  Accepted: ["ACCEPTED"],
  "In progress": active.slice(1),
  Completed: done,
  Cancelled: ["CANCELLED", "REJECTED", "EXPIRED"],
  Disputed: ["DISPUTED"],
};
export const columns: Record<string, string[]> = {
  applications: [
    "id",
    "name",
    "business",
    "business type",
    "experience",
    "location",
    "submitted",
    "status",
  ],
  mechanics: ["name", "business", "location", "availability", "status"],
  customers: ["name", "email", "location", "registered", "status"],
  admins: ["name", "email", "registered", "status"],
  bookings: [
    "id",
    "customer",
    "mechanic",
    "service",
    "vehicle",
    "created",
    "status",
  ],
  services: ["name", "description", "vehicles", "status"],
  reviews: [
    "id",
    "customer",
    "mechanic",
    "rating",
    "comment",
    "submitted",
    "status",
  ],
  complaints: [
    "id",
    "booking",
    "customer",
    "mechanic",
    "assigned",
    "created",
    "status",
  ],
  audit: ["actor", "action", "entity", "target", "created", "note"],
};
const states = [
  "DRAFT",
  "PENDING_VERIFICATION",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
];
export const filters: Record<string, string[]> = {
  applications: states,
  mechanics: states,
  customers: ["ACTIVE", "SUSPENDED", "UNVERIFIED"],
  bookings: Object.keys(groups),
  complaints: ["OPEN", "UNDER_REVIEW", "RESOLVED", "CLOSED"],
  reviews: ["VISIBLE", "REPORTED", "HIDDEN"],
  services: ["ACTIVE", "INACTIVE"],
};
export async function list(section: string, q: Query = {}, limit = 12) {
  if (!Object.hasOwn(queries, section)) return [];
  if (q.status && !filters[section]?.includes(q.status)) return [];
  const query = queries[section];
  const page = pageNumber(q.page);
  limit = Number.isSafeInteger(limit) ? Math.max(1, Math.min(100, limit)) : 12;
  const term = String(q.q || "")
    .trim()
    .slice(0, 100);
  const states =
    section === "bookings" && Object.hasOwn(groups, q.status)
      ? groups[q.status]
      : [String(q.status)];
  const status =
    q.status && section !== "audit"
      ? sql`and t.status in (${sql.join(
          states.map((s) => sql`${s}`),
          sql`,`,
        )})`
      : sql``;
  const key = columns[section].includes(q.sort)
    ? q.sort
    : columns[section].find((k) =>
        ["submitted", "registered", "created"].includes(k),
      ) || "name";
  const order =
    q.order === "asc" || (!q.order && key === "name") ? sql`asc` : sql`desc`;
  return rows(
    sql`select t.* from (${query}) t where true ${status} ${term ? sql`and to_jsonb(t)::text ilike ${"%" + term + "%"}` : sql``} order by ${sql.identifier(key)} ${order} nulls last,id limit ${limit + 1} offset ${(page - 1) * limit}`,
  );
}
export async function record(section: string, id: string) {
  const [item] = await rows(
    sql`select * from (${queries[section]}) t where id::text=${id} limit 1`,
  );
  return item;
}
export async function related(section: string, id: string) {
  const mechanic = ["applications", "mechanics"].includes(section);
  const entity = mechanic ? "applications" : section;
  const history = await rows(
    sql`select u.name actor,a.action,a.note,a.created from admin_audit a join auth_user u on u.id=a.actor where entity=${entity} and target=${id} order by created desc limit 50`,
  );
  const jobs =
    mechanic || section === "customers"
      ? await rows(
          sql`${job} where ${mechanic ? sql`b.mechanic` : sql`b.owner`}=${id} order by b.created desc limit 25`,
        )
      : [];
  const cars =
    section === "customers"
      ? await rows(
          sql`select registration,make,model,type from vehicles where owner=${id} limit 50`,
        )
      : [];
  const ratings = mechanic
    ? await rows(
        sql`select rating,comment,moderation from reviews join bookings on booking=id where mechanic=${id} order by submitted desc limit 25`,
      )
    : [];
  return { history, jobs, cars, ratings };
}
export async function stats(days=0) {
  const [s] = await rows(
    sql`select (select count(*) from auth_user where role='CUSTOMER') customers,(select count(*) from auth_user where role='MECHANIC') mechanics,(select count(*) from profiles where state='PENDING_VERIFICATION') pending,(select count(*) from complaints where status='OPEN') complaints,(select count(*) from reviews where moderation='REPORTED') reported,count(*) bookings,count(*) filter(where status in (${sql.join(
      active.map((s) => sql`${s}`),
      sql`,`,
    )})) active,count(*) filter(where status in ('COMPLETED','PAYMENT_PENDING','PAYMENT_COMPLETED')) completed,count(*) filter(where status='CANCELLED') cancelled from bookings ${days?sql`where created >= now()-${days}::int*interval '1 day'`:sql``}`,
  );
  return s;
}
export async function panel<T>(name:string, read:()=>Promise<T>):Promise<T|null> {
  try {
    return await read();
  } catch (error) {
    const cause = error instanceof Error ? error.cause ?? error : error;
    const code = cause && typeof cause === "object" && "code" in cause ? String(cause.code) : "";
    const timeout = cause instanceof Error && /timeout|timed out/i.test(cause.message);
    console.error("Admin read failed", {panel:name, code:/^[A-Z0-9_]{3,25}$/.test(code)?code:timeout?"TIMEOUT":"UNKNOWN"});
    return null;
  }
}

export function monthlyBookings(days=0) {
  const period=days?sql`where created >= now()-${days}::int*interval '1 day'`:sql``;
  return panel("monthly bookings",()=>rows(
    sql`select to_char(created,'YYYY-MM') as month,count(*) bookings from bookings ${period} group by 1 order by 1 desc limit 12`,
  ));
}

export async function analytics(days=0) {
  const period=days?sql`where created >= now()-${days}::int*interval '1 day'`:sql``;
  const monthly = await Promise.all([
    panel("registrations",()=>rows(
      sql`select to_char(created_at,'YYYY-MM') as month,count(*) filter(where role='CUSTOMER') customers,count(*) filter(where role='MECHANIC') mechanics from auth_user where role!='ADMIN' ${days?sql`and created_at >= now()-${days}::int*interval '1 day'`:sql``} group by 1 order by 1 desc limit 12`,
    )),
    monthlyBookings(days),
  ]);
  const distribution = await Promise.all([
    panel("services",()=>rows(
      sql`select service,count(*) bookings from bookings ${period} group by 1 order by 2 desc limit 12`,
    )),
    panel("coverage",()=>rows(
      sql`select data->>'location' area,count(*) mechanics from profiles where state='APPROVED' group by 1 order by 2 desc limit 12`,
    )),
  ]);
  return [...monthly,...distribution];
}
