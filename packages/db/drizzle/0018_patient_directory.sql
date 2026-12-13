CREATE TABLE "clinic_listing" (
	"organization_id" text PRIMARY KEY NOT NULL,
	"listed" boolean DEFAULT false NOT NULL,
	"city" text,
	"area" text,
	"tagline" text,
	"listed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clinic_listing" ADD CONSTRAINT "clinic_listing_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "clinic_listing_city_idx" ON "clinic_listing" USING btree ("listed","city");