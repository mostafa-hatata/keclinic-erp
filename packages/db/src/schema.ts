/**
 * KeClinic database schema.
 *
 * Multi-tenant model: one database, every business row carries `organizationId`
 * (a clinic). The app layer always scopes queries by the signed-in user's active
 * clinic (see apps/platform/src/server/tenant.ts).
 *
 * Tables `user`, `session`, `account`, `verification`, `organization`, `member`,
 * `invitation` follow the Better Auth core + organization plugin schema.
 */
import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  boolean,
  integer,
  numeric,
  jsonb,
  date,
  index,
  uniqueIndex,
  primaryKey,
  customType,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* ---------------------------------------------------------------- auth */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  locale: text("locale").notNull().default("ar"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    activeOrganizationId: text("active_organization_id"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** A clinic. Named `organization` because Better Auth's organization plugin owns it. */
export const organization = pgTable("organization", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").unique(),
  logo: text("logo"),
  metadata: text("metadata"),
  createdAt: createdAt(),
});

export const member = pgTable(
  "member",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** owner | admin | doctor | reception | accountant (comma separated allowed) */
    role: text("role").notNull().default("member"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("member_org_user_uq").on(t.organizationId, t.userId)],
);

export const invitation = pgTable("invitation", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: text("role"),
  status: text("status").notNull().default("pending"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  inviterId: text("inviter_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
});

/* -------------------------------------------------------------- clinic */

export const countryEnum = pgEnum("country", ["EG", "SA"]);
export const planEnum = pgEnum("plan", ["trial", "starter", "pro", "suspended"]);
/** clinic: a clinic or center with a team. solo: a freelance doctor's own practice (one doctor, many places). */
export const practiceKindEnum = pgEnum("practice_kind", ["clinic", "solo"]);

export type Weekday = "sat" | "sun" | "mon" | "tue" | "wed" | "thu" | "fri";
export type ClinicProfile = {
  address?: string;
  mapsUrl?: string;
  whatsapp?: string;
  email?: string;
  website?: string;
  about?: string;
  /** Egypt: tax registration number; Saudi: VAT number (15 digits). Printed on invoices. */
  taxNumber?: string;
  /** Commercial registration (السجل التجاري) */
  crNumber?: string;
  /** Opening hours per weekday, "HH:MM". A missing day means closed. */
  hours?: Partial<Record<Weekday, { open: string; close: string }>>;
};

export const clinicSettings = pgTable("clinic_settings", {
  organizationId: text("organization_id")
    .primaryKey()
    .references(() => organization.id, { onDelete: "cascade" }),
  country: countryEnum("country").notNull(),
  currency: text("currency").notNull(),
  timezone: text("timezone").notNull(),
  city: text("city"),
  phone: text("phone"),
  /** Specialty keys from templates.ts, e.g. ["aesthetics","dental"] */
  specialties: text("specialties").array().notNull().default([]),
  kind: practiceKindEnum("kind").notNull().default("clinic"),
  defaultLocale: text("default_locale").notNull().default("ar"),
  /** Public booking page at /book/<slug> is open to patients */
  onlineBooking: boolean("online_booking").notNull().default(false),
  /** Public clinic profile: address, contact, about, tax ids and opening hours (see ClinicProfile). */
  profile: jsonb("profile").$type<ClinicProfile>().notNull().default({}),
  plan: planEnum("plan").notNull().default("trial"),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
  onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** A clinic's branch (location). Every clinic has its main address in clinic_settings; branches add more. */
export const branch = pgTable(
  "branch",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    city: text("city"),
    address: text("address"),
    phone: text("phone"),
    mapsUrl: text("maps_url"),
    isMain: boolean("is_main").notNull().default(false),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("branch_org_idx").on(t.organizationId)],
);

export const service = pgTable(
  "service",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    specialty: text("specialty"),
    category: text("category"),
    nameAr: text("name_ar").notNull(),
    nameEn: text("name_en").notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(30),
    price: numeric("price", { precision: 12, scale: 2 }).notNull().default("0"),
    /** Number of sessions when sold as a package (1 = single visit) */
    sessions: integer("sessions").notNull().default(1),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("service_org_idx").on(t.organizationId)],
);

export const genderEnum = pgEnum("gender", ["female", "male"]);

export const patient = pgTable(
  "patient",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    gender: genderEnum("gender"),
    birthDate: date("birth_date"),
    /** Where the patient came from: instagram, google, referral, walk_in, campaign id... */
    source: text("source"),
    notes: text("notes"),
    /** Front-desk labels (VIP, wheelchair, hard of hearing...) and one line staff must see first */
    tags: text("tags").array().notNull().default([]),
    alert: text("alert"),
    /** Secret for the patient's own portal link (/p/<token>); created on first share */
    portalToken: text("portal_token").unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("patient_org_idx").on(t.organizationId),
    uniqueIndex("patient_org_phone_uq").on(t.organizationId, t.phone),
  ],
);

export const appointmentStatusEnum = pgEnum("appointment_status", [
  "booked",
  "confirmed",
  "arrived",
  "in_session",
  "completed",
  "cancelled",
  "no_show",
]);

export const appointment = pgTable(
  "appointment",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => patient.id, { onDelete: "restrict" }),
    serviceId: text("service_id").references(() => service.id, { onDelete: "set null" }),
    providerUserId: text("provider_user_id").references(() => user.id, { onDelete: "set null" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: appointmentStatusEnum("status").notNull().default("booked"),
    /** Reason when cancelled / no-show (feeds retention reports) */
    statusReason: text("status_reason"),
    source: text("source"),
    notes: text("notes"),
    price: numeric("price", { precision: 12, scale: 2 }),
    /** Room or device booked with this visit (laser machine, room 2...) */
    resourceId: text("resource_id").references(() => resource.id, { onDelete: "set null" }),
    /** When the visit consumes a session from a package the patient bought */
    patientPackageId: text("patient_package_id").references(() => patientPackage.id, { onDelete: "set null" }),
    /** Solo practices: the place outside KeClinic where the doctor sees this patient (null = their own clinic) */
    workplaceId: text("workplace_id").references(() => doctorWorkplace.id, { onDelete: "set null" }),
    /** Front desk: when the patient checked in, their queue number for the day, and when the doctor called them in */
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    queueNumber: integer("queue_number"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("appointment_org_start_idx").on(t.organizationId, t.startsAt),
    index("appointment_patient_idx").on(t.patientId),
    index("appointment_provider_start_idx").on(t.providerUserId, t.startsAt),
    index("appointment_resource_start_idx").on(t.resourceId, t.startsAt),
  ],
);

/** Append-only trail of who did what (medical + financial accountability). */
export const auditLog = pgTable(
  "audit_log",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id"),
    userId: text("user_id"),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    data: jsonb("data"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_org_created_idx").on(t.organizationId, t.createdAt)],
);

/** Feature flags per clinic, so new services can be rolled out gradually. */
export const clinicFeature = pgTable(
  "clinic_feature",
  {
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    feature: text("feature").notNull(),
    enabled: boolean("enabled").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.organizationId, t.feature] })],
);

/* ================================================================ team */

/** Per-clinic details of a team member: what shows on the calendar and what they earn. */
export const staffProfile = pgTable(
  "staff_profile",
  {
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    /** e.g. "أخصائية جلدية", "Dentist" */
    title: text("title"),
    phone: text("phone"),
    color: text("color").notNull().default("teal"),
    /** Takes appointments: shows as a calendar column and on the booking page */
    bookable: boolean("bookable").notNull().default(false),
    /** Patients can pick this doctor on the online booking page */
    bookableOnline: boolean("bookable_online").notNull().default(true),
    /** Share of the services they deliver (percent of the invoice line after discount) */
    commissionPercent: numeric("commission_percent", { precision: 5, scale: 2 }).notNull().default("0"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.organizationId, t.userId] })],
);

/** Weekly working hours per doctor (several rows a day for split shifts). Minutes since midnight, clinic time. */
export const workingHours = pgTable(
  "working_hours",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    /** 0 Sunday .. 6 Saturday */
    weekday: integer("weekday").notNull(),
    startMinute: integer("start_minute").notNull(),
    endMinute: integer("end_minute").notNull(),
    /** Solo practices: these hours are at this outside workplace (null = the practice's own place) */
    workplaceId: text("workplace_id").references(() => doctorWorkplace.id, { onDelete: "cascade" }),
  },
  (t) => [index("working_hours_org_user_idx").on(t.organizationId, t.userId)],
);

/* ============================================================ freelance */

export const workplacePayEnum = pgEnum("workplace_pay", ["percent", "per_visit", "own"]);

/**
 * A place outside KeClinic where a freelance doctor works (another clinic, a hospital, a center).
 * Lives in the doctor's solo practice. KeClinic clinics are not listed here: they are memberships.
 * Pay: percent = the doctor keeps `sharePercent` of each visit's price; per_visit = a fixed fee per
 * completed visit; own = the doctor keeps everything (rented room).
 */
export const doctorWorkplace = pgTable(
  "doctor_workplace",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    address: text("address"),
    phone: text("phone"),
    color: text("color").notNull().default("sky"),
    pay: workplacePayEnum("pay").notNull().default("percent"),
    sharePercent: numeric("share_percent", { precision: 5, scale: 2 }).notNull().default("50"),
    perVisitFee: numeric("per_visit_fee", { precision: 12, scale: 2 }).notNull().default("0"),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("doctor_workplace_org_idx").on(t.organizationId)],
);

/* ============================================================ resources */

export const resourceKindEnum = pgEnum("resource_kind", ["room", "device"]);

/** Rooms and devices that can be booked with an appointment. */
export const resource = pgTable(
  "resource",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    kind: resourceKindEnum("kind").notNull(),
    name: text("name").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("resource_org_idx").on(t.organizationId)],
);

/* ============================================================ packages */

/** A package the clinic sells, e.g. "6 laser sessions". */
export const servicePackage = pgTable(
  "service_package",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    serviceId: text("service_id").notNull().references(() => service.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    sessions: integer("sessions").notNull(),
    price: numeric("price", { precision: 12, scale: 2 }).notNull(),
    validityDays: integer("validity_days"),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("service_package_org_idx").on(t.organizationId)],
);

export const patientPackageStatusEnum = pgEnum("patient_package_status", ["active", "completed", "expired", "refunded"]);

/** A package bought by a patient; each completed visit uses one session. */
export const patientPackage = pgTable(
  "patient_package",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "restrict" }),
    packageId: text("package_id").references(() => servicePackage.id, { onDelete: "set null" }),
    serviceId: text("service_id").notNull().references(() => service.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    sessionsTotal: integer("sessions_total").notNull(),
    sessionsUsed: integer("sessions_used").notNull().default(0),
    price: numeric("price", { precision: 12, scale: 2 }).notNull(),
    status: patientPackageStatusEnum("status").notNull().default("active"),
    purchasedAt: timestamp("purchased_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    invoiceId: text("invoice_id"),
    createdAt: createdAt(),
  },
  (t) => [index("patient_package_patient_idx").on(t.patientId), index("patient_package_org_idx").on(t.organizationId)],
);

/* ============================================================ finance */

/** Per-clinic counters for human-readable numbers (INV-000123, PO-000045). */
export const counter = pgTable(
  "counter",
  {
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    value: integer("value").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.organizationId, t.key] })],
);

export const invoiceStatusEnum = pgEnum("invoice_status", ["draft", "issued", "partial", "paid", "void"]);

export const invoice = pgTable(
  "invoice",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "restrict" }),
    appointmentId: text("appointment_id").references(() => appointment.id, { onDelete: "set null" }),
    status: invoiceStatusEnum("status").notNull().default("issued"),
    subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull().default("0"),
    discount: numeric("discount", { precision: 12, scale: 2 }).notNull().default("0"),
    tax: numeric("tax", { precision: 12, scale: 2 }).notNull().default("0"),
    total: numeric("total", { precision: 12, scale: 2 }).notNull().default("0"),
    paid: numeric("paid", { precision: 12, scale: 2 }).notNull().default("0"),
    notes: text("notes"),
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    voidReason: text("void_reason"),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("invoice_org_number_uq").on(t.organizationId, t.number),
    index("invoice_org_issued_idx").on(t.organizationId, t.issuedAt),
    index("invoice_patient_idx").on(t.patientId),
  ],
);

export const invoiceItemKindEnum = pgEnum("invoice_item_kind", ["service", "product", "package", "custom"]);

export const invoiceItem = pgTable(
  "invoice_item",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    invoiceId: text("invoice_id").notNull().references(() => invoice.id, { onDelete: "cascade" }),
    kind: invoiceItemKindEnum("kind").notNull(),
    refId: text("ref_id"),
    description: text("description").notNull(),
    quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull().default("1"),
    unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
    discount: numeric("discount", { precision: 12, scale: 2 }).notNull().default("0"),
    total: numeric("total", { precision: 12, scale: 2 }).notNull(),
    providerUserId: text("provider_user_id").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [index("invoice_item_invoice_idx").on(t.invoiceId)],
);

export const paymentMethodEnum = pgEnum("payment_method", ["cash", "card", "transfer", "instapay", "wallet", "other", "online", "fawry"]);

/** Cash drawer session: opened in the morning, closed (counted) at end of day. */
export const cashSession = pgTable(
  "cash_session",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    openedAt: timestamp("opened_at", { withTimezone: true }).notNull().defaultNow(),
    openedByUserId: text("opened_by_user_id").references(() => user.id, { onDelete: "set null" }),
    openingCash: numeric("opening_cash", { precision: 12, scale: 2 }).notNull().default("0"),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    closedByUserId: text("closed_by_user_id").references(() => user.id, { onDelete: "set null" }),
    expectedCash: numeric("expected_cash", { precision: 12, scale: 2 }),
    countedCash: numeric("counted_cash", { precision: 12, scale: 2 }),
    difference: numeric("difference", { precision: 12, scale: 2 }),
    summary: jsonb("summary"),
    notes: text("notes"),
  },
  (t) => [index("cash_session_org_opened_idx").on(t.organizationId, t.openedAt)],
);

export const payment = pgTable(
  "payment",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    invoiceId: text("invoice_id").notNull().references(() => invoice.id, { onDelete: "restrict" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "restrict" }),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    method: paymentMethodEnum("method").notNull(),
    reference: text("reference"),
    cashSessionId: text("cash_session_id").references(() => cashSession.id, { onDelete: "set null" }),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
    receivedByUserId: text("received_by_user_id").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [index("payment_org_received_idx").on(t.organizationId, t.receivedAt), index("payment_invoice_idx").on(t.invoiceId)],
);

export const expense = pgTable(
  "expense",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    category: text("category").notNull(),
    description: text("description"),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    method: paymentMethodEnum("method").notNull().default("cash"),
    cashSessionId: text("cash_session_id").references(() => cashSession.id, { onDelete: "set null" }),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
    supplierId: text("supplier_id").references(() => supplier.id, { onDelete: "set null" }),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("expense_org_paid_idx").on(t.organizationId, t.paidAt)],
);

/* ============================================================ inventory */

export const productKindEnum = pgEnum("product_kind", ["consumable", "retail"]);

export const product = pgTable(
  "product",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    sku: text("sku"),
    name: text("name").notNull(),
    kind: productKindEnum("kind").notNull().default("consumable"),
    unit: text("unit").notNull().default("unit"),
    costPrice: numeric("cost_price", { precision: 12, scale: 2 }).notNull().default("0"),
    salePrice: numeric("sale_price", { precision: 12, scale: 2 }).notNull().default("0"),
    reorderLevel: numeric("reorder_level", { precision: 12, scale: 2 }).notNull().default("0"),
    trackExpiry: boolean("track_expiry").notNull().default(false),
    /**
     * Unit-dosed items (Botox, skin boosters, multi-dose vials). Stock, prices and usage are
     * counted in the dose unit (`unit`, e.g. "U" or "ml"); one sealed vial/ampoule/syringe holds
     * `packSize` of them. Null = sold and used as whole pieces.
     */
    packSize: numeric("pack_size", { precision: 12, scale: 2 }),
    /** Once opened (reconstituted), the container is good for this many hours; the rest is wasted after. Null = no limit. */
    openLifeHours: integer("open_life_hours"),
    /** One opened container may be shared between patients (Botox vial). False = per patient (filler syringe). */
    sharedOpen: boolean("shared_open").notNull().default(true),
    /** Powder reconstituted before use (Botox): opening asks how many ml of saline went in, and use can be typed in ml */
    dilutable: boolean("dilutable").notNull().default(false),
    /** The clinic's usual dilution (ml per container), offered when a vial is opened */
    defaultDilutionMl: numeric("default_dilution_ml", { precision: 8, scale: 2 }),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("product_org_idx").on(t.organizationId), uniqueIndex("product_org_sku_uq").on(t.organizationId, t.sku)],
);

export const warehouse = pgTable(
  "warehouse",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    /** Specialty whose services take their consumables from this store (e.g. "dental"); null = general */
    specialty: text("specialty"),
    createdAt: createdAt(),
  },
  (t) => [index("warehouse_org_idx").on(t.organizationId)],
);

/** On-hand quantity per product, warehouse and lot. The source of truth for stock. */
export const stockBatch = pgTable(
  "stock_batch",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull().references(() => product.id, { onDelete: "cascade" }),
    warehouseId: text("warehouse_id").notNull().references(() => warehouse.id, { onDelete: "cascade" }),
    lot: text("lot").notNull().default(""),
    expiresAt: date("expires_at"),
    quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull().default("0"),
    unitCost: numeric("unit_cost", { precision: 12, scale: 2 }).notNull().default("0"),
    createdAt: createdAt(),
  },
  (t) => [
    index("stock_batch_product_idx").on(t.productId, t.warehouseId),
    uniqueIndex("stock_batch_uq").on(t.productId, t.warehouseId, t.lot),
  ],
);

export const stockMovementTypeEnum = pgEnum("stock_movement_type", [
  "receive",
  "consume",
  "sale",
  "adjust",
  "transfer_in",
  "transfer_out",
  "return",
  /** What was left in an opened container when it expired or was thrown away */
  "waste",
]);

/** Append-only log of every stock change (quantity is signed). */
export const stockMovement = pgTable(
  "stock_movement",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull().references(() => product.id, { onDelete: "cascade" }),
    warehouseId: text("warehouse_id").notNull().references(() => warehouse.id, { onDelete: "cascade" }),
    batchId: text("batch_id").references(() => stockBatch.id, { onDelete: "set null" }),
    type: stockMovementTypeEnum("type").notNull(),
    quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
    unitCost: numeric("unit_cost", { precision: 12, scale: 2 }),
    refType: text("ref_type"),
    refId: text("ref_id"),
    note: text("note"),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("stock_movement_org_created_idx").on(t.organizationId, t.createdAt), index("stock_movement_product_idx").on(t.productId)],
);

/** Products a service uses up; deducted automatically when a visit is completed. */
export const serviceConsumable = pgTable(
  "service_consumable",
  {
    serviceId: text("service_id").notNull().references(() => service.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull().references(() => product.id, { onDelete: "cascade" }),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.serviceId, t.productId] })],
);

export const supplier = pgTable(
  "supplier",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    phone: text("phone"),
    email: text("email"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [index("supplier_org_idx").on(t.organizationId)],
);

export const purchaseOrderStatusEnum = pgEnum("purchase_order_status", ["draft", "ordered", "received", "cancelled"]);

export const purchaseOrder = pgTable(
  "purchase_order",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    supplierId: text("supplier_id").references(() => supplier.id, { onDelete: "set null" }),
    warehouseId: text("warehouse_id").notNull().references(() => warehouse.id, { onDelete: "restrict" }),
    status: purchaseOrderStatusEnum("status").notNull().default("ordered"),
    total: numeric("total", { precision: 12, scale: 2 }).notNull().default("0"),
    notes: text("notes"),
    orderedAt: timestamp("ordered_at", { withTimezone: true }).notNull().defaultNow(),
    receivedAt: timestamp("received_at", { withTimezone: true }),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("purchase_order_org_number_uq").on(t.organizationId, t.number)],
);

export const purchaseOrderItem = pgTable(
  "purchase_order_item",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    purchaseOrderId: text("purchase_order_id").notNull().references(() => purchaseOrder.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull().references(() => product.id, { onDelete: "restrict" }),
    quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
    unitCost: numeric("unit_cost", { precision: 12, scale: 2 }).notNull(),
    lot: text("lot"),
    expiresAt: date("expires_at"),
  },
  (t) => [index("purchase_order_item_po_idx").on(t.purchaseOrderId)],
);

/* ============================================================ medical record */

/** Raw bytes (photos). Small, resized images only: the app caps each upload. */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => "bytea" });

/** Standing facts about a patient that every doctor must see first. One row per patient. */
export const medicalProfile = pgTable("medical_profile", {
  patientId: text("patient_id").primaryKey().references(() => patient.id, { onDelete: "cascade" }),
  organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
  allergies: text("allergies").array().notNull().default([]),
  conditions: text("conditions").array().notNull().default([]),
  medications: text("medications").array().notNull().default([]),
  bloodType: text("blood_type"),
  /** Fitzpatrick I-VI, used by laser and peel settings */
  skinType: text("skin_type"),
  notes: text("notes"),
  updatedByUserId: text("updated_by_user_id").references(() => user.id, { onDelete: "set null" }),
  updatedAt: updatedAt(),
});

export const medicalEntryKindEnum = pgEnum("medical_entry_kind", [
  "note",
  "diagnosis",
  "procedure",
  "prescription",
  "vitals",
  "tooth",
  "aesthetic",
]);

/**
 * One line in the patient's medical history. `specialty` says which chart it belongs to
 * (general, dental, aesthetics) and `data` holds the structured fields of that kind:
 * tooth: { teeth: number[] (FDI), condition, status: planned|done, surfaces? }
 * aesthetic: { areas: string[], product?, units?, lot?, device?, fluence?, spot?, session? }
 * vitals: { bp?, pulse?, temp?, weight?, height?, spo2?, sugar? }
 * prescription: { dose?, frequency?, duration? }
 */
export const medicalEntry = pgTable(
  "medical_entry",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "restrict" }),
    appointmentId: text("appointment_id").references(() => appointment.id, { onDelete: "set null" }),
    specialty: text("specialty").notNull().default("general"),
    kind: medicalEntryKindEnum("kind").notNull(),
    title: text("title").notNull(),
    notes: text("notes"),
    data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    /** When the patient should come back for this (recall / follow-up) */
    nextDueOn: date("next_due_on"),
    providerUserId: text("provider_user_id").references(() => user.id, { onDelete: "set null" }),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    /** Medical lines are never hard-deleted: a mistake is struck out and stays in the audit trail */
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("medical_entry_patient_idx").on(t.patientId, t.occurredAt),
    index("medical_entry_org_due_idx").on(t.organizationId, t.nextDueOn),
  ],
);

export const photoPhaseEnum = pgEnum("photo_phase", ["before", "after", "progress", "xray"]);

/** Before/after photos and X-rays, resized in the browser before upload. */
export const patientPhoto = pgTable(
  "patient_photo",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    entryId: text("entry_id").references(() => medicalEntry.id, { onDelete: "set null" }),
    phase: photoPhaseEnum("phase").notNull(),
    area: text("area"),
    caption: text("caption"),
    contentType: text("content_type").notNull(),
    bytes: bytea("bytes").notNull(),
    size: integer("size").notNull(),
    takenAt: timestamp("taken_at", { withTimezone: true }).notNull().defaultNow(),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("patient_photo_patient_idx").on(t.patientId, t.takenAt)],
);

/**
 * Cached AI summary of a patient's history, one per patient and language. `inputHash` is a hash
 * of exactly what was sent, so the app only calls the AI again when the history has changed.
 */
export const aiSummary = pgTable(
  "ai_summary",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id").notNull().references(() => organization.id, { onDelete: "cascade" }),
    patientId: text("patient_id").notNull().references(() => patient.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(),
    /** doctor: clinical brief from the medical record; reception: visits, bookings and money for the desk. */
    audience: text("audience").$type<"doctor" | "reception">().notNull().default("doctor"),
    content: jsonb("content").$type<{ summary: string; lastTime: string[]; nextSteps: string[]; watchOuts: string[] }>().notNull(),
    inputHash: text("input_hash").notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("ai_summary_patient_locale_audience_uq").on(t.patientId, t.locale, t.audience)],
);

/* ================================================================ crm */

export * from "./schema-crm";

/* ============================================================ freelance */

export * from "./schema-doctor";

/* ======================================================== integrations */

export * from "./schema-integrations";

/* ============================================== competitor-driven modules */

export * from "./schema-extra";
/* ================================================================ care */

export * from "./schema-care";

/* =============================================================== admin */

export * from "./schema-admin";

/* =========================================================== marketing */

export * from "./schema-marketing";

/* ============================================================ payments */

export * from "./schema-payments";

/* ======================================================== AI assistant */

export * from "./schema-ai";

/* ======================================================= ai secretary */

export * from "./schema-secretary";

/* ================================================ before & after photos */

export * from "./schema-photos";

/* =========================================================== directory */

export * from "./schema-directory";

/* ===================================================== prescriptions (QR) */

export * from "./schema-rx";

/* ========================================================= no-show risk */

export * from "./schema-noshow";

/* ======================================= clinical workflow (Dec 2026) */

export * from "./schema-workflow";
