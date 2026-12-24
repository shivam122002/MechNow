import { boolean, pgTable, text, uuid, serial, index, uniqueIndex } from "drizzle-orm/pg-core";

export const serviceCategories = pgTable("service_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description").notNull().default(""),
  types: text("types")
    .array()
    .notNull()
    .default(["Bike", "Scooter", "Car", "Truck"]),
  active: boolean("active").notNull().default(true),
});
export * from "./auth";
import { user } from "./auth";
import { jsonb, timestamp, pgEnum, integer } from "drizzle-orm/pg-core";
export const state = pgEnum("application_state", [
  "DRAFT",
  "UNDER_REVIEW",
  "PENDING_VERIFICATION",
  "APPROVED",
  "REJECTED",
  "SUSPENDED",
  "COMPLETE",
]);
export type Offer = {
  name: string;
  description: string;
  price: string;
  types: string[];
};
export const profiles = pgTable("profiles", {
  preferredLanguage: text("preferred_language").notNull().default("eng_Latn"),
  id: text("id")
    .primaryKey()
    .references(() => user.id),
  submitted: timestamp("submitted", { withTimezone: true }),
  online: boolean("online").default(false).notNull(),
  revision: integer("revision").default(0).notNull(),
  offers: jsonb("offers").$type<Offer[]>(),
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
  make: text("make"),
  type: text("type"),
});
export const bookingStatus = pgEnum("booking_status", [
  "REQUESTED",
  "SEARCHING_MECHANIC",
  "MECHANIC_ASSIGNED",
  "ACCEPTED",
  "ON_THE_WAY",
  "ARRIVED",
  "ESTIMATE_PENDING",
  "ESTIMATE_APPROVED",
  "SERVICE_IN_PROGRESS",
  "COMPLETED",
  "PAYMENT_PENDING",
  "PAYMENT_COMPLETED",
  "CANCELLED",
  "REJECTED",
  "EXPIRED",
  "DISPUTED",
]);
export const bookings = pgTable("bookings", {
  problemLanguage: text("problem_language"),
  id: uuid("id").defaultRandom().primaryKey(),
  owner: text("owner")
    .notNull()
    .references(() => user.id),
  mechanic: text("mechanic")
    .notNull()
    .references(() => profiles.id),
  vehicle: uuid("vehicle").references(() => vehicles.id, {
    onDelete: "set null",
  }),
  registration: text("registration").notNull(),
  business: text("business").notNull(),
  service: text("service").notNull(),
  address: text("address").notNull(),
  servicePoint: text("service_point"),
  locationData: jsonb("location_data").$type<{formattedAddress:string;locality?:string;city?:string;state?:string;postalCode?:string;landmark?:string}>(),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  estimate: integer("estimate"),
  scope: text("scope"),
  completed: timestamp("completed", { withTimezone: true }),
  vehicleLabel: text("vehicle_label"),
  problem: text("problem").notNull(),
  status: bookingStatus("status").default("REQUESTED").notNull(),
  created: timestamp("created", { withTimezone: true }).defaultNow().notNull(),
});
export const paymentStatus = pgEnum("payment_status", ["PENDING", "SUCCEEDED", "FAILED", "CASH_CONFIRMED"]);
export const payments = pgTable("payments", {
  id: uuid("id").defaultRandom().primaryKey(),
  booking: uuid("booking").notNull().unique().references(() => bookings.id),
  amount: integer("amount").notNull(),
  provider: text("provider").notNull().default("mock"),
  providerOrderId: text("provider_order_id"),
  providerPaymentId: text("provider_payment_id"),
  providerSignature: text("provider_signature"),
  invoiceNumber: text("invoice_number").unique(),
  status: paymentStatus("status").notNull().default("PENDING"),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  actor: text("actor").references(() => user.id),
  paidAt: timestamp("paid_at", {withTimezone:true}),
  created: timestamp("created", {withTimezone:true}).notNull().defaultNow(),
});
export const earnings = pgTable("mechanic_earnings", {
  id: uuid("id").defaultRandom().primaryKey(),
  booking: uuid("booking").notNull().unique().references(() => bookings.id),
  mechanic: text("mechanic").notNull().references(() => profiles.id),
  gross: integer("gross").notNull(),
  platformFee: integer("platform_fee").notNull(),
  net: integer("net").notNull(),
  created: timestamp("created", {withTimezone:true}).notNull().defaultNow(),
});
export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id),
  type: text("type").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  data: jsonb("data").$type<Record<string,string>>().notNull().default({}),
  relatedBookingId: uuid("related_booking_id").references(() => bookings.id),
  isRead: boolean("is_read").notNull().default(false),
  readAt: timestamp("read_at", {withTimezone:true}),
  created: timestamp("created", {withTimezone:true}).notNull().defaultNow(),
}, table => [
  index("notifications_user_created").on(table.userId, table.created),
  index("notifications_user_unread").on(table.userId, table.isRead),
  uniqueIndex("notifications_event_once").on(table.userId, table.type, table.relatedBookingId),
]);
export const bookingLocations = pgTable("booking_locations", {
  id: uuid("id").defaultRandom().primaryKey(),
  booking: uuid("booking").notNull().references(() => bookings.id),
  userId: text("user_id").notNull().references(() => user.id),
  latitude: text("latitude").notNull(),
  longitude: text("longitude").notNull(),
  accuracy: text("accuracy"),
  heading: text("heading"),
  speed: text("speed"),
  recordedAt: timestamp("recorded_at", {withTimezone:true}).notNull().defaultNow(),
}, table => [uniqueIndex("booking_locations_participant").on(table.booking,table.userId), index("booking_locations_recent").on(table.booking,table.recordedAt)]);
export const messages = pgTable("booking_messages", {
  bodyLanguage: text("body_language"),
  id: serial("id").primaryKey(),
  booking: uuid("booking").notNull().references(() => bookings.id),
  sender: text("sender").notNull().references(() => user.id),
  clientId: uuid("client_id").notNull(),
  body: text("body").notNull(),
  created: timestamp("created", {withTimezone:true}).notNull().defaultNow(),
}, table => [
  uniqueIndex("booking_message_retry").on(table.booking, table.sender, table.clientId),
  index("booking_message_history").on(table.booking, table.id),
  index("booking_message_rate").on(table.sender, table.created),
]);

import { check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
export const translations = pgTable("content_translations", {
  id: serial("id").primaryKey(),
  booking: uuid("booking").references(() => bookings.id, {onDelete:"cascade"}),
  message: integer("message").references(() => messages.id, {onDelete:"cascade"}),
  source: text("source").notNull(),
  target: text("target").notNull(),
  version: text("version").notNull(),
  status: text("status").notNull(),
  result: text("result"),
  attempt: uuid("attempt").notNull(),
  created: timestamp("created",{withTimezone:true}).defaultNow().notNull(),
  updated: timestamp("updated",{withTimezone:true}).defaultNow().notNull(),
}, t => [
  check("translation_subject",sql`num_nonnulls(${t.booking}, ${t.message}) = 1`),
  check("translation_state",sql`${t.status} in ('processing','completed','failed') and (${t.status}='completed') = (${t.result} is not null)`),
  uniqueIndex("translated_message").on(t.message,t.target,t.version),
  uniqueIndex("translated_problem").on(t.booking,t.target,t.version),
]);

export const reviews = pgTable("reviews", {
  booking: uuid("booking")
    .primaryKey()
    .references(() => bookings.id),
  submitted: timestamp("submitted", { withTimezone: true }),
  moderation: text("moderation").notNull().default("VISIBLE"),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
});
export const restrictions = pgTable("restrictions", {
  id: text("id")
    .primaryKey()
    .references(() => user.id),
  suspended: boolean("suspended").notNull(),
});
export const complaints = pgTable("complaints", {
  id: uuid("id").defaultRandom().primaryKey(),
  booking: uuid("booking")
    .notNull()
    .references(() => bookings.id),
  assigned: text("assigned")
    .notNull()
    .references(() => user.id),
  description: text("description").notNull(),
  evidence: text("evidence"),
  status: text("status").notNull().default("OPEN"),
  resolution: text("resolution"),
  created: timestamp("created", { withTimezone: true }).defaultNow().notNull(),
});
export const audit = pgTable("admin_audit", {
  id: uuid("id").defaultRandom().primaryKey(),
  actor: text("actor")
    .notNull()
    .references(() => user.id),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  target: text("target").notNull(),
  note: text("note").notNull(),
  created: timestamp("created", { withTimezone: true }).defaultNow().notNull(),
});

export const placesBudget = pgTable("places_budget", {
  day: text("day").primaryKey(),
  requests: integer("requests").notNull(),
  blocked: boolean("blocked").notNull().default(false),
});
