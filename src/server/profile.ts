import { headers } from "next/headers";
import { auth } from "./auth";
import { getDatabase } from "@/db";
import { profiles, user, restrictions } from "@/db/schema";
import { and, eq } from "drizzle-orm";

export async function current() {
  const session = await auth().api.getSession({ headers: await headers() });
  if (!session?.user.emailVerified) return null;
  const [row] = await getDatabase()
    .select({ role: user.role, blocked: restrictions.suspended })
    .from(user)
    .leftJoin(restrictions, eq(user.id, restrictions.id))
    .where(and(eq(user.id, session.user.id), eq(user.emailVerified, true)));
  if (!row || row.blocked) return null;
  return { ...session.user, role: row.role };
}
export const eligible = and(
  eq(profiles.online, true),
  eq(user.role, "MECHANIC"),
  eq(profiles.state, "APPROVED"),
);
export async function canAccept(id: string) {
  const rows = await getDatabase()
    .select({ id: profiles.id })
    .from(profiles)
    .innerJoin(user, eq(user.id, profiles.id))
    .where(and(eligible, eq(profiles.id, id)));
  return rows.length === 1;
}
