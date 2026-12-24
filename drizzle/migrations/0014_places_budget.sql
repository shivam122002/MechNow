CREATE TABLE "places_budget" (
	"day" text PRIMARY KEY NOT NULL,
	"requests" integer NOT NULL,
	"blocked" boolean DEFAULT false NOT NULL
);
