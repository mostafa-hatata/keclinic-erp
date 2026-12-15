DROP INDEX "ai_summary_patient_locale_uq";--> statement-breakpoint
ALTER TABLE "ai_summary" ADD COLUMN "audience" text DEFAULT 'doctor' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "ai_summary_patient_locale_audience_uq" ON "ai_summary" USING btree ("patient_id","locale","audience");