CREATE TABLE "case_photo" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"patient_id" text NOT NULL,
	"service_id" text,
	"title" text NOT NULL,
	"caption" text,
	"before_photo_id" text NOT NULL,
	"after_photo_id" text NOT NULL,
	"consent_form_id" text,
	"consent_withdrawn_at" timestamp with time zone,
	"published" boolean DEFAULT false NOT NULL,
	"published_at" timestamp with time zone,
	"position" integer DEFAULT 0 NOT NULL,
	"created_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "case_photo" ADD CONSTRAINT "case_photo_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_photo" ADD CONSTRAINT "case_photo_patient_id_patient_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patient"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_photo" ADD CONSTRAINT "case_photo_service_id_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."service"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_photo" ADD CONSTRAINT "case_photo_before_photo_id_patient_photo_id_fk" FOREIGN KEY ("before_photo_id") REFERENCES "public"."patient_photo"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_photo" ADD CONSTRAINT "case_photo_after_photo_id_patient_photo_id_fk" FOREIGN KEY ("after_photo_id") REFERENCES "public"."patient_photo"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_photo" ADD CONSTRAINT "case_photo_consent_form_id_consent_form_id_fk" FOREIGN KEY ("consent_form_id") REFERENCES "public"."consent_form"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_photo" ADD CONSTRAINT "case_photo_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "case_photo_patient_idx" ON "case_photo" USING btree ("patient_id","created_at");--> statement-breakpoint
CREATE INDEX "case_photo_org_pub_idx" ON "case_photo" USING btree ("organization_id","published");