CREATE TYPE "public"."payment_status" AS ENUM('PENDING', 'SUCCEEDED', 'FAILED', 'CASH_CONFIRMED');--> statement-breakpoint
CREATE TABLE "mechanic_earnings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking" uuid NOT NULL,
	"mechanic" text NOT NULL,
	"gross" integer NOT NULL,
	"platform_fee" integer NOT NULL,
	"net" integer NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mechanic_earnings_booking_unique" UNIQUE("booking")
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking" uuid NOT NULL,
	"amount" integer NOT NULL,
	"provider" text DEFAULT 'mock' NOT NULL,
	"status" "payment_status" DEFAULT 'PENDING' NOT NULL,
	"idempotency_key" text NOT NULL,
	"actor" text,
	"paid_at" timestamp with time zone,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_booking_unique" UNIQUE("booking"),
	CONSTRAINT "payments_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
ALTER TABLE "mechanic_earnings" ADD CONSTRAINT "mechanic_earnings_booking_bookings_id_fk" FOREIGN KEY ("booking") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mechanic_earnings" ADD CONSTRAINT "mechanic_earnings_mechanic_profiles_id_fk" FOREIGN KEY ("mechanic") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_booking_bookings_id_fk" FOREIGN KEY ("booking") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_actor_auth_user_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;