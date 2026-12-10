/**
 * Front desk, team and specialty stores against a real Postgres. Skipped without DATABASE_URL.
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq } from "drizzle-orm";
import { db, sql } from "../client";
import { newId } from "../ids";
import { appointment, member, organization, patient, product, service, serviceConsumable, staffProfile, stockBatch, user, warehouse } from "../schema";
import { changeAppointmentStatus, createInvoice, doctorCommissions, receiveStock, warehouseForService } from "./index";

const enabled = !!process.env.DATABASE_URL;
const orgId = newId("org");
const docId = newId("usr");
let patientId = "";
let dentalSvc = "";
let laserSvc = "";
let productId = "";
let dentalStore = "";

describe("front desk and team (integration)", { skip: !enabled }, () => {
  before(async () => {
    await db.insert(organization).values({ id: orgId, name: "Front clinic", slug: orgId });
    await db.insert(user).values({ id: docId, name: "Dr Mona", email: `${docId}@test.local` });
    await db.insert(member).values({ id: newId("mem"), organizationId: orgId, userId: docId, role: "doctor" });
    await db.insert(staffProfile).values({ organizationId: orgId, userId: docId, bookable: true, commissionPercent: "10" });
    patientId = newId("pat");
    await db.insert(patient).values({ id: patientId, organizationId: orgId, fullName: "Omar", phone: "011" + Date.now() });
    dentalSvc = newId("svc");
    laserSvc = newId("svc");
    await db.insert(service).values([
      { id: dentalSvc, organizationId: orgId, specialty: "dental", nameAr: "حشو", nameEn: "Filling", price: "500" },
      { id: laserSvc, organizationId: orgId, specialty: "aesthetics", nameAr: "ليزر", nameEn: "Laser", price: "1000" },
    ]);
    productId = newId("prd");
    await db.insert(product).values({ id: productId, organizationId: orgId, name: "Composite" });
    dentalStore = newId("wh");
    await db.insert(warehouse).values({ id: dentalStore, organizationId: orgId, name: "Dental store", specialty: "dental" });
    await db.insert(serviceConsumable).values([
      { serviceId: dentalSvc, productId, organizationId: orgId, quantity: "1" },
      { serviceId: laserSvc, productId, organizationId: orgId, quantity: "1" },
    ]);
    await db.transaction((tx) => receiveStock(tx, { organizationId: orgId, productId, warehouseId: dentalStore, quantity: 5, unitCost: 20 }));
  });

  after(async () => {
    await sql`delete from organization where id = ${orgId}`.catch(() => {});
    await sql`delete from "user" where id = ${docId}`.catch(() => {});
    await sql.end();
  });

  it("takes a specialty's materials from that specialty's store", async () => {
    assert.equal(await warehouseForService(db, orgId, dentalSvc), dentalStore);
    const general = await warehouseForService(db, orgId, laserSvc);
    assert.notEqual(general, dentalStore);

    const mk = async (serviceId: string, price: string) => {
      const id = newId("apt");
      await db.insert(appointment).values({ id, organizationId: orgId, patientId, serviceId, providerUserId: docId, price, startsAt: new Date(), endsAt: new Date(Date.now() + 30 * 6e4) });
      return id;
    };
    const dental = await mk(dentalSvc, "500");
    await changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: dental, status: "completed", timeZone: "Africa/Cairo" });
    const [inDental] = await db.select().from(stockBatch).where(and(eq(stockBatch.productId, productId), eq(stockBatch.warehouseId, dentalStore)));
    assert.equal(Number(inDental!.quantity), 4);

    // check-in gives queue numbers 1, 2 the same day; calling in stamps startedAt
    const a1 = await mk(laserSvc, "1000");
    const a2 = await mk(laserSvc, "1000");
    await changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: a1, status: "arrived", timeZone: "Africa/Cairo" });
    await changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: a2, status: "arrived", timeZone: "Africa/Cairo" });
    await changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: a2, status: "in_session", timeZone: "Africa/Cairo" });
    const rows = await db.select().from(appointment).where(eq(appointment.organizationId, orgId));
    const q = (id: string) => rows.find((r) => r.id === id)!;
    assert.equal(q(dental).queueNumber, 1);
    assert.deepEqual([q(a1).queueNumber, q(a2).queueNumber], [2, 3]);
    assert.ok(q(a2).startedAt && q(a2).checkedInAt);
    assert.equal(q(a1).startedAt, null);
  });

  it("pays doctors their rate on the services they delivered", async () => {
    await createInvoice(db, { organizationId: orgId, userId: null, patientId, items: [{ kind: "service", refId: dentalSvc, providerUserId: docId }] });
    const rows = await doctorCommissions(db, orgId, new Date(Date.now() - 864e5), new Date(Date.now() + 864e5));
    const mona = rows.find((r) => r.userId === docId);
    assert.equal(mona?.billed, 500);
    assert.equal(mona?.commission, 50);
    assert.equal(mona?.visits, 1);
  });
});
