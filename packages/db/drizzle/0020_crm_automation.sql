CREATE TABLE "crm_settings" (
	"organization_id" text PRIMARY KEY NOT NULL,
	"lead_assign" text DEFAULT 'none' NOT NULL,
	"assign_roles" text DEFAULT 'reception,admin,owner' NOT NULL,
	"last_assigned_user_id" text,
	"auto_daily_cap" integer DEFAULT 40 NOT NULL,
	"auto_from_hour" integer DEFAULT 11 NOT NULL,
	"auto_to_hour" integer DEFAULT 20 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "crm_recall_rule" ADD COLUMN "auto_send" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "crm_settings" ADD CONSTRAINT "crm_settings_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;