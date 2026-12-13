/**
 * Before and after cases: two photos from the patient's medical record (patient_photo) paired
 * as one result, with the patient's consent to publish them.
 *
 * The photos stay in the patient's file (clinical staff only). A case can be shown on the
 * clinic's website only after the patient signs a publishing consent (a consent_form made
 * from the "photos_publish" preset), and stops showing the moment the clinic records that
 * the patient withdrew it. No name or patient detail is ever shown publicly.
 */
import { boolean, index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { organization, patient, patientPhoto, service, user } from "./schema";
import { consentForm } from "./schema-extra";

export const casePhoto = pgTable(
  "case_photo",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    serviceId: text("service_id").references(() => service.id, { onDelete: "set null" }),
    /** What was done, shown under the photos on the website: "Lip filler", "Laser, 6 sessions" */
    title: text("title").notNull(),
    /** Short public caption (optional) */
    caption: text("caption"),
    /** Deleting either photo from the record deletes the case (and takes it off the website) */
    beforePhotoId: text("before_photo_id").notNull().references(() => patientPhoto.id, { onDelete: "cascade" }),
    afterPhotoId: text("after_photo_id").notNull().references(() => patientPhoto.id, { onDelete: "cascade" }),
    /** The publishing consent the patient signs (null until the clinic asks for it) */
    consentFormId: text("consent_form_id").references(() => consentForm.id, { onDelete: "set null" }),
    /** The patient took their consent back: never public again */
    consentWithdrawnAt: timestamp("consent_withdrawn_at", { withTimezone: true }),
    published: boolean("published").notNull().default(false),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    /** Order on the website (lower first) */
    position: integer("position").notNull().default(0),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("case_photo_patient_idx").on(t.patientId, t.createdAt), index("case_photo_org_pub_idx").on(t.organizationId, t.published)],
);
