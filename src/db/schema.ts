import { boolean, pgTable, text, uuid } from "drizzle-orm/pg-core";

export const serviceCategories = pgTable("service_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  active: boolean("active").notNull().default(true),
});
export * from "./auth";
import { user } from "./auth";
import { jsonb, timestamp, pgEnum, integer } from "drizzle-orm/pg-core";
export const state = pgEnum("application_state", [
  "DRAFT",
  "PENDING_VERIFICATION",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
  "COMPLETE",
]);
export const profiles = pgTable("profiles", {
  id: text("id")
    .primaryKey()
    .references(() => user.id),
  step: integer("step").default(2).notNull(),
  state: state("state").default("DRAFT").notNull(),
  data: jsonb("data").$type<Record<string, string>>().default({}).notNull(),
  files: jsonb("files").$type<Record<string, string>>().default({}).notNull(),
  note: text("note"),
});
export const decisions = pgTable("verification_decisions", {
  id: uuid("id").defaultRandom().primaryKey(),
  applicant: text("applicant")
    .notNull()
    .references(() => profiles.id),
  actor: text("actor")
    .notNull()
    .references(() => user.id),
  state: state("state").notNull(),
  note: text("note").notNull(),
  created: timestamp("created", { withTimezone: true }).defaultNow().notNull(),
});
export const vehicles = pgTable("vehicles", {
  id: uuid("id").defaultRandom().primaryKey(),
  owner: text("owner")
    .notNull()
    .references(() => user.id),
  registration: text("registration").unique().notNull(),
  model: text("model").notNull(),
});
