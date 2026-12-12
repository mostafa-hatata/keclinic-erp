CREATE TABLE "admin_member" (
	"email" text PRIMARY KEY NOT NULL,
	"role" text DEFAULT 'viewer' NOT NULL,
	"added_by_email" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
