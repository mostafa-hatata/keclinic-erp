CREATE TABLE "prescription" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"rx_id" text NOT NULL,
	"number" integer NOT NULL,
	"code" text NOT NULL,
	"appointment_id" text,
	"issued_by_user_id" text,
	"items" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dispensed_at" timestamp with time zone,
	"dispensed_by" text,
	"voided_at" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"reminders_on" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rx_reminder" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"prescription_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"send_at" timestamp with time zone NOT NULL,
	"drugs" text[] DEFAULT '{}' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"message_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "no_show_action" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"appointment_id" text NOT NULL,
	"kind" text NOT NULL,
	"score" integer NOT NULL,
	"user_id" text,
	"channel" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "no_show_setting" (
	"organization_id" text PRIMARY KEY NOT NULL,
	"auto_confirm" boolean DEFAULT true NOT NULL,
	"high_from" integer DEFAULT 40 NOT NULL,
	"deposit_from" integer DEFAULT 55 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "prescription" ADD CONSTRAINT "prescription_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prescription" ADD CONSTRAINT "prescription_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prescription" ADD CONSTRAINT "prescription_appointment_id_appointment_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointment"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prescription" ADD CONSTRAINT "prescription_issued_by_user_id_user_id_fk" FOREIGN KEY ("issued_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rx_reminder" ADD CONSTRAINT "rx_reminder_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rx_reminder" ADD CONSTRAINT "rx_reminder_prescription_id_prescription_id_fk" FOREIGN KEY ("prescription_id") REFERENCES "public"."prescription"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rx_reminder" ADD CONSTRAINT "rx_reminder_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "no_show_action" ADD CONSTRAINT "no_show_action_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "no_show_action" ADD CONSTRAINT "no_show_action_appointment_id_appointment_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointment"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "no_show_action" ADD CONSTRAINT "no_show_action_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "no_show_setting" ADD CONSTRAINT "no_show_setting_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "prescription_rx_uq" ON "prescription" USING btree ("organization_id","rx_id");--> statement-breakpoint
CREATE UNIQUE INDEX "prescription_code_uq" ON "prescription" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "prescription_org_number_uq" ON "prescription" USING btree ("organization_id","number");--> statement-breakpoint
CREATE INDEX "prescription_patient_idx" ON "prescription" USING btree ("patient_id","issued_at");--> statement-breakpoint
CREATE INDEX "rx_reminder_due_idx" ON "rx_reminder" USING btree ("status","send_at");--> statement-breakpoint
CREATE INDEX "rx_reminder_rx_idx" ON "rx_reminder" USING btree ("prescription_id");--> statement-breakpoint
CREATE INDEX "no_show_action_appt_idx" ON "no_show_action" USING btree ("appointment_id");--> statement-breakpoint
CREATE INDEX "no_show_action_org_idx" ON "no_show_action" USING btree ("organization_id","created_at");