/**
 * KeClinic patient directory: a public list of subscribed clinics at app.keclinic.online/<lang>/clinics,
 * searchable by specialty and city, where patients book straight into the clinic's calendar.
 * A clinic appears only when it opts in here and its online booking is open.
 */
import { boolean, index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { organization } from "./schema";

export const clinicListing = pgTable(
  "clinic_listing",
  {
    organizationId: text("organization_id")
      .primaryKey()
      .references(() => organization.id, { onDelete: "cascade" }),
    /** The clinic chose to show in the directory */
    listed: boolean("listed").notNull().default(false),
    /** City key from apps/platform/src/lib/directory/cities.ts, e.g. "cairo", "riyadh" */
    city: text("city"),
    /** District or neighbourhood in the clinic's own words, e.g. "المعادي" */
    area: text("area"),
    /** One line under the clinic's name on its directory card */
    tagline: text("tagline"),
    listedAt: timestamp("listed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("clinic_listing_city_idx").on(t.listed, t.city)],
);
