import { drizzle } from "drizzle-orm/node-postgres";
import { serverEnv } from "@/lib/env";
import * as schema from "./schema";

let connection: ReturnType<typeof connect> | undefined;
function connect(url: string) {
  return drizzle({ connection: { connectionString: url, connectionTimeoutMillis: 3000 }, schema });
}

export function getDatabase() {
  if (!serverEnv.DATABASE_URL) throw new Error("Database configuration required");
  return connection ??= connect(serverEnv.DATABASE_URL);
}
