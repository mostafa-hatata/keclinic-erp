CREATE TABLE "followup_rule" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"key" text,
	"specialty" text,
	"after_days" integer NOT NULL,
	"message" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "followup_send" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"rule_id" text NOT NULL,
	"appointment_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"doctor_user_id" text,
	"due_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"sent_at" timestamp with time zone,
	"body" text,
	"reply_flag" text,
	"reply_summary" text,
	"replied_at" timestamp with time zone,
	"reviewed_at" timestamp with time zone,
	"reviewed_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "secretary_settings" (
	"organization_id" text PRIMARY KEY NOT NULL,
	"replies" boolean DEFAULT true NOT NULL,
	"follow_ups" boolean DEFAULT true NOT NULL,
	"notes" text,
	"monthly_cap" integer DEFAULT 1000 NOT NULL,
	"handoff_user_id" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wa_conversation" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"connection_id" text,
	"phone" text NOT NULL,
	"contact_name" text,
	"patient_id" text,
	"mode" text DEFAULT 'ai' NOT NULL,
	"handoff_reason" text,
	"handoff_at" timestamp with time zone,
	"urgent" boolean DEFAULT false NOT NULL,
	"last_inbound_at" timestamp with time zone,
	"last_message_at" timestamp with time zone,
	"window_started_at" timestamp with time zone,
	"window_replies" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	"unread" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wa_message" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"direction" text NOT NULL,
	"author" text NOT NULL,
	"body" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"external_id" text,
	"user_id" text,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "followup_rule" ADD CONSTRAINT "followup_rule_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "followup_send" ADD CONSTRAINT "followup_send_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "followup_send" ADD CONSTRAINT "followup_send_rule_id_followup_rule_id_fk" FOREIGN KEY ("rule_id") REFERENCES "public"."followup_rule"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "followup_send" ADD CONSTRAINT "followup_send_appointment_id_appointment_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointment"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "followup_send" ADD CONSTRAINT "followup_send_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "followup_send" ADD CONSTRAINT "followup_send_doctor_user_id_user_id_fk" FOREIGN KEY ("doctor_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "followup_send" ADD CONSTRAINT "followup_send_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "secretary_settings" ADD CONSTRAINT "secretary_settings_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "secretary_settings" ADD CONSTRAINT "secretary_settings_handoff_user_id_user_id_fk" FOREIGN KEY ("handoff_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wa_conversation" ADD CONSTRAINT "wa_conversation_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wa_conversation" ADD CONSTRAINT "wa_conversation_connection_id_integration_connection_id_fk" FOREIGN KEY ("connection_id") REFERENCES "public"."integration_connection"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wa_conversation" ADD CONSTRAINT "wa_conversation_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wa_message" ADD CONSTRAINT "wa_message_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wa_message" ADD CONSTRAINT "wa_message_conversation_id_wa_conversation_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."wa_conversation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wa_message" ADD CONSTRAINT "wa_message_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "followup_rule_key_uq" ON "followup_rule" USING btree ("organization_id","key");--> statement-breakpoint
CREATE INDEX "followup_rule_org_idx" ON "followup_rule" USING btree ("organization_id");--> statement-breakpoint
CREATE UNIQUE INDEX "followup_send_uq" ON "followup_send" USING btree ("rule_id","appointment_id");--> statement-breakpoint
CREATE INDEX "followup_send_due_idx" ON "followup_send" USING btree ("status","due_at");--> statement-breakpoint
CREATE INDEX "followup_send_flag_idx" ON "followup_send" USING btree ("organization_id","reply_flag","reviewed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "wa_conversation_phone_uq" ON "wa_conversation" USING btree ("organization_id","phone");--> statement-breakpoint
CREATE INDEX "wa_conversation_org_idx" ON "wa_conversation" USING btree ("organization_id","last_message_at");--> statement-breakpoint
CREATE INDEX "wa_message_conv_idx" ON "wa_message" USING btree ("conversation_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "wa_message_ext_uq" ON "wa_message" USING btree ("organization_id","external_id");