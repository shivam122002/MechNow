CREATE TABLE "content_translations" (
	"id" serial PRIMARY KEY NOT NULL,
	"booking" uuid,
	"message" integer,
	"source" text NOT NULL,
	"target" text NOT NULL,
	"version" text NOT NULL,
	"status" text NOT NULL,
	"result" text,
	"attempt" uuid NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	"updated" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "translation_subject" CHECK (num_nonnulls("content_translations"."booking", "content_translations"."message") = 1),
	CONSTRAINT "translation_state" CHECK ("content_translations"."status" in ('processing','completed','failed') and ("content_translations"."status"='completed') = ("content_translations"."result" is not null))
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "problem_language" text;--> statement-breakpoint
ALTER TABLE "booking_messages" ADD COLUMN "body_language" text;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "preferred_language" text DEFAULT 'eng_Latn' NOT NULL;--> statement-breakpoint
ALTER TABLE "content_translations" ADD CONSTRAINT "content_translations_booking_bookings_id_fk" FOREIGN KEY ("booking") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_translations" ADD CONSTRAINT "content_translations_message_booking_messages_id_fk" FOREIGN KEY ("message") REFERENCES "public"."booking_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "translated_message" ON "content_translations" USING btree ("message","target","version");--> statement-breakpoint
CREATE UNIQUE INDEX "translated_problem" ON "content_translations" USING btree ("booking","target","version");