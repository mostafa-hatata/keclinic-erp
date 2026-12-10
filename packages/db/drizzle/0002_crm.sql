CREATE TYPE "public"."crm_lead_stage" AS ENUM('new', 'contacted', 'interested', 'booked', 'converted', 'lost');--> statement-breakpoint
CREATE TYPE "public"."crm_message_status" AS ENUM('queued', 'sent', 'delivered', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."crm_recall_status" AS ENUM('due', 'contacted', 'booked', 'dismissed');--> statement-breakpoint
CREATE TYPE "public"."crm_task_status" AS ENUM('open', 'done', 'cancelled');--> statement-breakpoint
CREATE TABLE "crm_activity" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"lead_id" text,
	"patient_id" text,
	"type" text NOT NULL,
	"outcome" text,
	"body" text,
	"data" jsonb,
	"user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crm_campaign" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"name" text NOT NULL,
	"channel" text NOT NULL,
	"specialty" text,
	"service_id" text,
	"segment_id" text,
	"utm_campaign" text,
	"spend" numeric(12, 2) DEFAULT '0' NOT NULL,
	"message" text,
	"starts_on" timestamp with time zone,
	"ends_on" timestamp with time zone,
	"active" boolean DEFAULT true NOT NULL,
	"created_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crm_lead" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"full_name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"gender" text,
	"source" text DEFAULT 'other' NOT NULL,
	"campaign_id" text,
	"utm" jsonb,
	"specialty" text,
	"service_id" text,
	"stage" "crm_lead_stage" DEFAULT 'new' NOT NULL,
	"lost_reason" text,
	"value" numeric(12, 2),
	"owner_user_id" text,
	"patient_id" text,
	"next_follow_up_at" timestamp with time zone,
	"last_contact_at" timestamp with time zone,
	"converted_at" timestamp with time zone,
	"first_message" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crm_message" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"channel" text DEFAULT 'whatsapp' NOT NULL,
	"to_phone" text NOT NULL,
	"body" text NOT NULL,
	"status" "crm_message_status" DEFAULT 'queued' NOT NULL,
	"lead_id" text,
	"patient_id" text,
	"campaign_id" text,
	"recall_id" text,
	"provider_message_id" text,
	"error" text,
	"sent_at" timestamp with time zone,
	"created_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crm_recall" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"rule_id" text NOT NULL,
	"source_appointment_id" text NOT NULL,
	"service_id" text,
	"due_at" timestamp with time zone NOT NULL,
	"status" "crm_recall_status" DEFAULT 'due' NOT NULL,
	"booked_appointment_id" text,
	"contacted_at" timestamp with time zone,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crm_recall_rule" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"key" text,
	"specialty" text,
	"name" text NOT NULL,
	"service_category" text,
	"service_keyword" text,
	"service_id" text,
	"kind" text DEFAULT 'recall' NOT NULL,
	"interval_days" integer NOT NULL,
	"message" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crm_segment" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"name" text NOT NULL,
	"filters" jsonb NOT NULL,
	"created_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crm_task" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"lead_id" text,
	"patient_id" text,
	"recall_id" text,
	"title" text NOT NULL,
	"type" text DEFAULT 'call' NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"assigned_user_id" text,
	"status" "crm_task_status" DEFAULT 'open' NOT NULL,
	"completed_at" timestamp with time zone,
	"outcome" text,
	"created_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "crm_activity" ADD CONSTRAINT "crm_activity_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_activity" ADD CONSTRAINT "crm_activity_lead_id_crm_lead_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."crm_lead"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_activity" ADD CONSTRAINT "crm_activity_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_activity" ADD CONSTRAINT "crm_activity_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_campaign" ADD CONSTRAINT "crm_campaign_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_campaign" ADD CONSTRAINT "crm_campaign_service_id_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."service"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_campaign" ADD CONSTRAINT "crm_campaign_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_lead" ADD CONSTRAINT "crm_lead_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_lead" ADD CONSTRAINT "crm_lead_campaign_id_crm_campaign_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."crm_campaign"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_lead" ADD CONSTRAINT "crm_lead_service_id_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."service"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_lead" ADD CONSTRAINT "crm_lead_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_lead" ADD CONSTRAINT "crm_lead_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_message" ADD CONSTRAINT "crm_message_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_message" ADD CONSTRAINT "crm_message_lead_id_crm_lead_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."crm_lead"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_message" ADD CONSTRAINT "crm_message_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_message" ADD CONSTRAINT "crm_message_campaign_id_crm_campaign_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."crm_campaign"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_message" ADD CONSTRAINT "crm_message_recall_id_crm_recall_id_fk" FOREIGN KEY ("recall_id") REFERENCES "public"."crm_recall"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_message" ADD CONSTRAINT "crm_message_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_recall" ADD CONSTRAINT "crm_recall_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_recall" ADD CONSTRAINT "crm_recall_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_recall" ADD CONSTRAINT "crm_recall_rule_id_crm_recall_rule_id_fk" FOREIGN KEY ("rule_id") REFERENCES "public"."crm_recall_rule"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_recall" ADD CONSTRAINT "crm_recall_source_appointment_id_appointment_id_fk" FOREIGN KEY ("source_appointment_id") REFERENCES "public"."appointment"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_recall" ADD CONSTRAINT "crm_recall_service_id_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."service"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_recall" ADD CONSTRAINT "crm_recall_booked_appointment_id_appointment_id_fk" FOREIGN KEY ("booked_appointment_id") REFERENCES "public"."appointment"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_recall_rule" ADD CONSTRAINT "crm_recall_rule_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_recall_rule" ADD CONSTRAINT "crm_recall_rule_service_id_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."service"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_segment" ADD CONSTRAINT "crm_segment_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_segment" ADD CONSTRAINT "crm_segment_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_task" ADD CONSTRAINT "crm_task_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_task" ADD CONSTRAINT "crm_task_lead_id_crm_lead_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."crm_lead"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_task" ADD CONSTRAINT "crm_task_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_task" ADD CONSTRAINT "crm_task_assigned_user_id_user_id_fk" FOREIGN KEY ("assigned_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_task" ADD CONSTRAINT "crm_task_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "crm_activity_lead_idx" ON "crm_activity" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "crm_activity_patient_idx" ON "crm_activity" USING btree ("patient_id");--> statement-breakpoint
CREATE INDEX "crm_activity_org_created_idx" ON "crm_activity" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "crm_campaign_org_idx" ON "crm_campaign" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "crm_campaign_utm_idx" ON "crm_campaign" USING btree ("organization_id","utm_campaign");--> statement-breakpoint
CREATE INDEX "crm_lead_org_stage_idx" ON "crm_lead" USING btree ("organization_id","stage");--> statement-breakpoint
CREATE INDEX "crm_lead_org_phone_idx" ON "crm_lead" USING btree ("organization_id","phone");--> statement-breakpoint
CREATE INDEX "crm_lead_org_created_idx" ON "crm_lead" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "crm_lead_campaign_idx" ON "crm_lead" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "crm_message_status_idx" ON "crm_message" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "crm_message_org_idx" ON "crm_message" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "crm_recall_rule_appt_uq" ON "crm_recall" USING btree ("rule_id","source_appointment_id");--> statement-breakpoint
CREATE INDEX "crm_recall_org_due_idx" ON "crm_recall" USING btree ("organization_id","status","due_at");--> statement-breakpoint
CREATE INDEX "crm_recall_patient_idx" ON "crm_recall" USING btree ("patient_id");--> statement-breakpoint
CREATE INDEX "crm_recall_rule_org_idx" ON "crm_recall_rule" USING btree ("organization_id");--> statement-breakpoint
CREATE UNIQUE INDEX "crm_recall_rule_org_key_uq" ON "crm_recall_rule" USING btree ("organization_id","key");--> statement-breakpoint
CREATE INDEX "crm_segment_org_idx" ON "crm_segment" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "crm_task_org_due_idx" ON "crm_task" USING btree ("organization_id","status","due_at");--> statement-breakpoint
CREATE INDEX "crm_task_lead_idx" ON "crm_task" USING btree ("lead_id");--> statement-breakpoint
CREATE INDEX "crm_task_patient_idx" ON "crm_task" USING btree ("patient_id");