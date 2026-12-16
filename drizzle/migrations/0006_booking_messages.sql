CREATE TABLE "booking_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"booking" uuid NOT NULL,
	"sender" text NOT NULL,
	"client_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "booking_messages" ADD CONSTRAINT "booking_messages_booking_bookings_id_fk" FOREIGN KEY ("booking") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_messages" ADD CONSTRAINT "booking_messages_sender_auth_user_id_fk" FOREIGN KEY ("sender") REFERENCES "public"."auth_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "booking_message_retry" ON "booking_messages" USING btree ("booking","sender","client_id");--> statement-breakpoint
CREATE INDEX "booking_message_history" ON "booking_messages" USING btree ("booking","id");--> statement-breakpoint
CREATE INDEX "booking_message_rate" ON "booking_messages" USING btree ("sender","created");