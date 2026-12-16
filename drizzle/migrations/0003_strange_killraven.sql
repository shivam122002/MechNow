CREATE TYPE "public"."booking_status" AS ENUM('REQUESTED', 'SEARCHING_MECHANIC', 'MECHANIC_ASSIGNED', 'ACCEPTED', 'ON_THE_WAY', 'ARRIVED', 'ESTIMATE_PENDING', 'ESTIMATE_APPROVED', 'SERVICE_IN_PROGRESS', 'COMPLETED', 'PAYMENT_PENDING', 'PAYMENT_COMPLETED', 'CANCELLED', 'REJECTED', 'EXPIRED', 'DISPUTED');--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner" text NOT NULL,
	"mechanic" text NOT NULL,
	"vehicle" uuid,
	"registration" text NOT NULL,
	"business" text NOT NULL,
	"service" text NOT NULL,
	"address" text NOT NULL,
	"problem" text NOT NULL,
	"status" "booking_status" DEFAULT 'REQUESTED' NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"booking" uuid PRIMARY KEY NOT NULL,
	"rating" integer NOT NULL,
	"comment" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "make" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "type" text;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_owner_auth_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_mechanic_profiles_id_fk" FOREIGN KEY ("mechanic") REFERENCES "public"."profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_vehicle_vehicles_id_fk" FOREIGN KEY ("vehicle") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_booking_bookings_id_fk" FOREIGN KEY ("booking") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;