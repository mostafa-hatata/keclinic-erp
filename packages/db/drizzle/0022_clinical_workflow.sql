ALTER TYPE "public"."stock_movement_type" ADD VALUE 'waste';--> statement-breakpoint
CREATE TABLE "appointment_reassign" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"appointment_id" text NOT NULL,
	"from_user_id" text,
	"to_user_id" text NOT NULL,
	"reason" text NOT NULL,
	"note" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"requested_by_user_id" text,
	"decided_by_user_id" text,
	"decided_at" timestamp with time zone,
	"decision_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "case_sheet" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"appointment_id" text,
	"template_id" text,
	"name" text NOT NULL,
	"sections" jsonb NOT NULL,
	"values" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"provider_user_id" text,
	"signed_at" timestamp with time zone,
	"voided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "case_sheet_template" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"builtin_key" text,
	"name" text NOT NULL,
	"specialty" text DEFAULT 'general' NOT NULL,
	"sections" jsonb NOT NULL,
	"service_ids" text[] DEFAULT '{}' NOT NULL,
	"product_id" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lab_order_item" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"lab_order_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"test_id" text,
	"name" text NOT NULL,
	"unit" text,
	"ref_low" numeric(14, 4),
	"ref_high" numeric(14, 4),
	"ref_text" text,
	"value" numeric(14, 4),
	"value_text" text,
	"flag" text,
	"result_at" timestamp with time zone,
	"entered_by" text
);
--> statement-breakpoint
CREATE TABLE "lab_test" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"code" text,
	"name" text NOT NULL,
	"kind" text DEFAULT 'lab' NOT NULL,
	"panels" text[] DEFAULT '{}' NOT NULL,
	"unit" text,
	"ref_low" numeric(14, 4),
	"ref_high" numeric(14, 4),
	"ref_text" text,
	"ref_by_sex" jsonb,
	"specimen" text,
	"patient_instructions" text,
	"price" numeric(12, 2),
	"cost" numeric(12, 2),
	"service_id" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "open_container" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"product_id" text NOT NULL,
	"warehouse_id" text NOT NULL,
	"batch_id" text,
	"lot" text DEFAULT '' NOT NULL,
	"units_total" numeric(12, 2) NOT NULL,
	"units_left" numeric(12, 2) NOT NULL,
	"dilution_ml" numeric(8, 2),
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"use_by" timestamp with time zone,
	"patient_id" text,
	"closed_at" timestamp with time zone,
	"closed_reason" text,
	"opened_by_user_id" text
);
--> statement-breakpoint
CREATE TABLE "print_layout" (
	"organization_id" text PRIMARY KEY NOT NULL,
	"paper" text DEFAULT 'A4' NOT NULL,
	"letterhead" boolean DEFAULT false NOT NULL,
	"margin_top_mm" integer DEFAULT 12 NOT NULL,
	"margin_bottom_mm" integer DEFAULT 12 NOT NULL,
	"show_logo" boolean DEFAULT true NOT NULL,
	"show_doctor_signature" boolean DEFAULT true NOT NULL,
	"show_patient_phone" boolean DEFAULT false NOT NULL,
	"font_scale" integer DEFAULT 100 NOT NULL,
	"header_note" text,
	"footer_note" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "security_setting" (
	"organization_id" text PRIMARY KEY NOT NULL,
	"idle_minutes" integer DEFAULT 30 NOT NULL,
	"log_record_views" boolean DEFAULT true NOT NULL,
	"export_reason" boolean DEFAULT false NOT NULL,
	"patient_uploads" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN "pack_size" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN "open_life_hours" integer;--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN "shared_open" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN "dilutable" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "product" ADD COLUMN "default_dilution_ml" numeric(8, 2);--> statement-breakpoint
ALTER TABLE "lab_order" ADD COLUMN "sample_code" text;--> statement-breakpoint
ALTER TABLE "lab_order" ADD COLUMN "specimen" text;--> statement-breakpoint
ALTER TABLE "lab_order" ADD COLUMN "collected_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "lab_order" ADD COLUMN "lab_token" text;--> statement-breakpoint
ALTER TABLE "lab_order" ADD COLUMN "external_ref" text;--> statement-breakpoint
ALTER TABLE "patient_document" ADD COLUMN "source" text DEFAULT 'staff' NOT NULL;--> statement-breakpoint
ALTER TABLE "patient_document" ADD COLUMN "reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "patient_document" ADD COLUMN "reviewed_by_user_id" text;--> statement-breakpoint
ALTER TABLE "appointment_reassign" ADD CONSTRAINT "appointment_reassign_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_reassign" ADD CONSTRAINT "appointment_reassign_appointment_id_appointment_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointment"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_reassign" ADD CONSTRAINT "appointment_reassign_from_user_id_user_id_fk" FOREIGN KEY ("from_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_reassign" ADD CONSTRAINT "appointment_reassign_to_user_id_user_id_fk" FOREIGN KEY ("to_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_reassign" ADD CONSTRAINT "appointment_reassign_requested_by_user_id_user_id_fk" FOREIGN KEY ("requested_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "appointment_reassign" ADD CONSTRAINT "appointment_reassign_decided_by_user_id_user_id_fk" FOREIGN KEY ("decided_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_sheet" ADD CONSTRAINT "case_sheet_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_sheet" ADD CONSTRAINT "case_sheet_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_sheet" ADD CONSTRAINT "case_sheet_appointment_id_appointment_id_fk" FOREIGN KEY ("appointment_id") REFERENCES "public"."appointment"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_sheet" ADD CONSTRAINT "case_sheet_template_id_case_sheet_template_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."case_sheet_template"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_sheet" ADD CONSTRAINT "case_sheet_provider_user_id_user_id_fk" FOREIGN KEY ("provider_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_sheet_template" ADD CONSTRAINT "case_sheet_template_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_sheet_template" ADD CONSTRAINT "case_sheet_template_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_sheet_template" ADD CONSTRAINT "case_sheet_template_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_order_item" ADD CONSTRAINT "lab_order_item_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_order_item" ADD CONSTRAINT "lab_order_item_lab_order_id_lab_order_id_fk" FOREIGN KEY ("lab_order_id") REFERENCES "public"."lab_order"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_order_item" ADD CONSTRAINT "lab_order_item_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_order_item" ADD CONSTRAINT "lab_order_item_test_id_lab_test_id_fk" FOREIGN KEY ("test_id") REFERENCES "public"."lab_test"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_test" ADD CONSTRAINT "lab_test_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lab_test" ADD CONSTRAINT "lab_test_service_id_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."service"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "open_container" ADD CONSTRAINT "open_container_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "open_container" ADD CONSTRAINT "open_container_product_id_product_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."product"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "open_container" ADD CONSTRAINT "open_container_warehouse_id_warehouse_id_fk" FOREIGN KEY ("warehouse_id") REFERENCES "public"."warehouse"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "open_container" ADD CONSTRAINT "open_container_batch_id_stock_batch_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."stock_batch"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "open_container" ADD CONSTRAINT "open_container_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "open_container" ADD CONSTRAINT "open_container_opened_by_user_id_user_id_fk" FOREIGN KEY ("opened_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "print_layout" ADD CONSTRAINT "print_layout_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "security_setting" ADD CONSTRAINT "security_setting_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "appointment_reassign_org_status_idx" ON "appointment_reassign" USING btree ("organization_id","status");--> statement-breakpoint
CREATE INDEX "appointment_reassign_appt_idx" ON "appointment_reassign" USING btree ("appointment_id");--> statement-breakpoint
CREATE INDEX "case_sheet_patient_idx" ON "case_sheet" USING btree ("patient_id","created_at");--> statement-breakpoint
CREATE INDEX "case_sheet_org_idx" ON "case_sheet" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "case_sheet_template_org_idx" ON "case_sheet_template" USING btree ("organization_id");--> statement-breakpoint
CREATE UNIQUE INDEX "case_sheet_template_builtin_uq" ON "case_sheet_template" USING btree ("organization_id","builtin_key");--> statement-breakpoint
CREATE INDEX "lab_order_item_order_idx" ON "lab_order_item" USING btree ("lab_order_id");--> statement-breakpoint
CREATE INDEX "lab_order_item_patient_idx" ON "lab_order_item" USING btree ("patient_id","name");--> statement-breakpoint
CREATE INDEX "lab_test_org_idx" ON "lab_test" USING btree ("organization_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lab_test_org_name_uq" ON "lab_test" USING btree ("organization_id","name");--> statement-breakpoint
CREATE INDEX "open_container_open_idx" ON "open_container" USING btree ("organization_id","product_id","closed_at");--> statement-breakpoint
ALTER TABLE "patient_document" ADD CONSTRAINT "patient_document_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;