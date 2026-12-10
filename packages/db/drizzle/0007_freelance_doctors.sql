CREATE TYPE "public"."practice_kind" AS ENUM('clinic', 'solo');--> statement-breakpoint
CREATE TYPE "public"."workplace_pay" AS ENUM('percent', 'per_visit', 'own');--> statement-breakpoint
CREATE TYPE "public"."clinic_invite_status" AS ENUM('pending', 'accepted', 'declined', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."consent_method" AS ENUM('signed_form', 'verbal_witnessed', 'patient_request');--> statement-breakpoint
CREATE TABLE "doctor_workplace" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"name" text NOT NULL,
	"address" text,
	"phone" text,
	"color" text DEFAULT 'sky' NOT NULL,
	"pay" "workplace_pay" DEFAULT 'percent' NOT NULL,
	"share_percent" numeric(5, 2) DEFAULT '50' NOT NULL,
	"per_visit_fee" numeric(12, 2) DEFAULT '0' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clinic_invite" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"doctor_user_id" text NOT NULL,
	"role" text DEFAULT 'doctor' NOT NULL,
	"title" text,
	"commission_percent" numeric(5, 2) DEFAULT '0' NOT NULL,
	"status" "clinic_invite_status" DEFAULT 'pending' NOT NULL,
	"invited_by_user_id" text,
	"responded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "record_share" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"doctor_user_id" text NOT NULL,
	"consent_method" "consent_method" NOT NULL,
	"consent_note" text,
	"granted_by_user_id" text,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "appointment" ADD COLUMN "workplace_id" text;--> statement-breakpoint
ALTER TABLE "clinic_settings" ADD COLUMN "kind" "practice_kind" DEFAULT 'clinic' NOT NULL;--> statement-breakpoint
ALTER TABLE "working_hours" ADD COLUMN "workplace_id" text;--> statement-breakpoint
ALTER TABLE "doctor_workplace" ADD CONSTRAINT "doctor_workplace_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinic_invite" ADD CONSTRAINT "clinic_invite_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinic_invite" ADD CONSTRAINT "clinic_invite_doctor_user_id_user_id_fk" FOREIGN KEY ("doctor_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clinic_invite" ADD CONSTRAINT "clinic_invite_invited_by_user_id_user_id_fk" FOREIGN KEY ("invited_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record_share" ADD CONSTRAINT "record_share_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record_share" ADD CONSTRAINT "record_share_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record_share" ADD CONSTRAINT "record_share_doctor_user_id_user_id_fk" FOREIGN KEY ("doctor_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record_share" ADD CONSTRAINT "record_share_granted_by_user_id_user_id_fk" FOREIGN KEY ("granted_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "doctor_workplace_org_idx" ON "doctor_workplace" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "clinic_invite_doctor_idx" ON "clinic_invite" USING btree ("doctor_user_id","status");--> statement-breakpoint
CREATE INDEX "clinic_invite_org_idx" ON "clinic_invite" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "record_share_doctor_idx" ON "record_share" USING btree ("doctor_user_id","expires_at");--> statement-breakpoint
CREATE INDEX "record_share_patient_idx" ON "record_share" USING btree ("organization_id","patient_id");--> statement-breakpoint
CREATE UNIQUE INDEX "record_share_active_uq" ON "record_share" USING btree ("organization_id","patient_id","doctor_user_id") WHERE revoked_at is null;--> statement-breakpoint
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_workplace_id_doctor_workplace_id_fk" FOREIGN KEY ("workplace_id") REFERENCES "public"."doctor_workplace"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "working_hours" ADD CONSTRAINT "working_hours_workplace_id_doctor_workplace_id_fk" FOREIGN KEY ("workplace_id") REFERENCES "public"."doctor_workplace"("id") ON DELETE cascade ON UPDATE no action;