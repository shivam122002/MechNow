CREATE TABLE "admin_audit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor" text NOT NULL,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"target" text NOT NULL,
	"note" text NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "complaints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking" uuid NOT NULL,
	"assigned" text NOT NULL,
	"description" text NOT NULL,
	"evidence" text,
	"status" text DEFAULT 'OPEN' NOT NULL,
	"resolution" text,
	"created" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "restrictions" (
	"id" text PRIMARY KEY NOT NULL,
	"suspended" boolean NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "submitted" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "submitted" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "moderation" text DEFAULT 'VISIBLE' NOT NULL;--> statement-breakpoint
ALTER TABLE "service_categories" ADD COLUMN "description" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "service_categories" ADD COLUMN "types" text[] DEFAULT '{"Bike","Scooter","Car","Truck"}' NOT NULL;--> statement-breakpoint
ALTER TABLE "admin_audit" ADD CONSTRAINT "admin_audit_actor_auth_user_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_booking_bookings_id_fk" FOREIGN KEY ("booking") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complaints" ADD CONSTRAINT "complaints_assigned_auth_user_id_fk" FOREIGN KEY ("assigned") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restrictions" ADD CONSTRAINT "restrictions_id_auth_user_id_fk" FOREIGN KEY ("id") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
INSERT INTO service_categories(name) VALUES ('General Repair'),('Engine Repair'),('Battery Problems'),('Tyre Puncture'),('Brake Repair'),('Oil Change'),('Vehicle Maintenance'),('Emergency Assistance'),('Towing'),('Electrical Issues'),('AC Repair'),('Other Services') ON CONFLICT (name) DO NOTHING;
--> statement-breakpoint
INSERT INTO admin_audit(actor,action,entity,target,note,created) SELECT actor,state::text,'applications',applicant,note,created FROM verification_decisions;
