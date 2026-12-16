ALTER TYPE "public"."application_state" ADD VALUE 'UNDER_REVIEW' BEFORE 'PENDING_VERIFICATION';--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "estimate" integer;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "scope" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "completed" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "vehicle_label" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "online" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "revision" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "offers" jsonb;