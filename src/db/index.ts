import { drizzle } from "drizzle-orm/node-postgres";
import { serverEnv } from "@/lib/env";
import * as schema from "./schema";

// Keep one pool across development module reloads.
const shared = globalThis as typeof globalThis & { mechNowDb?: ReturnType<typeof connect> };
function connect(url: string) {
  const db = drizzle({ connection: { connectionString: url, connectionTimeoutMillis: 8000, max: 10 }, schema });
  db.$client.on("error", (error: Error) => console.error("Idle PostgreSQL connection failed", error.name));
  return db;
}

export function getDatabase() {
  if (!serverEnv.DATABASE_URL) throw new Error("Database configuration required");
  return shared.mechNowDb ??= connect(serverEnv.DATABASE_URL);
}
