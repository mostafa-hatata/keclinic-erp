/** Development seed: one demo clinic for a demo user. Never run in production. */
import { eq } from "drizzle-orm";
import { db, sql } from "./client";
import { newId } from "./ids";
import { user, patient, organization } from "./schema";
import { createClinicWithTemplates } from "./onboarding";

if (process.env.NODE_ENV === "production") throw new Error("Refusing to seed production");

const email = "demo@keclinic.local";
let [u] = await db.select().from(user).where(eq(user.email, email));
if (!u) {
  [u] = await db.insert(user).values({ id: newId("usr"), name: "Demo Doctor", email, emailVerified: true }).returning();
}
const existing = await db.select().from(organization).limit(1);
if (existing.length === 0) {
  const orgId = await createClinicWithTemplates(db, {
    userId: u!.id,
    name: "عيادة تجريبية",
    country: "EG",
    city: "القاهرة",
    specialties: ["aesthetics", "dental"],
  });
  await db.insert(patient).values([
    { id: newId("pat"), organizationId: orgId, fullName: "سارة أحمد", phone: "+201000000001", gender: "female", source: "instagram" },
    { id: newId("pat"), organizationId: orgId, fullName: "محمد علي", phone: "+201000000002", gender: "male", source: "google" },
  ]);
  console.log("seeded clinic", orgId);
} else {
  console.log("seed skipped: data exists");
}
await sql.end();
