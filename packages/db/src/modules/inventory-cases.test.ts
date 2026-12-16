/**
 * The 50 inventory cases (INV-01 ... INV-50) Mostafa asked for, December 2026.
 * Botox vials reconstituted and shared, skin boosters by the ml, fillers per patient,
 * bookings holding materials, the doctor adding items during the visit, invoices, voids,
 * expiry after opening, waste, shortages and specialty stores.
 *
 * INV-01..30 are pure rules and always run; INV-31..50 need DATABASE_URL.
 */
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { and, eq, isNull } from "drizzle-orm";
import { db, sql } from "../client";
import { CASE_SHEET_TEMPLATES } from "../clinical-templates";
import { newId } from "../ids";
import { appointment, openContainer, organization, patient, product, service, serviceConsumable, warehouse } from "../schema";
import {
  availableStock,
  bookingStockCheck,
  changeAppointmentStatus,
  cleanCaseValues,
  createInvoice,
  discardContainer,
  expireOpenContainers,
  inPacks,
  planUnitUse,
  receiveStock,
  reservedStock,
  setVisitProductUse,
  stockLevels,
  unitCost,
  useProductUnits,
  voidInvoice,
  type OpenBox,
  type SealedLot,
} from "./index";

const now = new Date("2026-12-16T10:00:00Z");
const today = "2026-12-16";
const botox = { packSize: 100, openLifeHours: 24, sharedOpen: true, dilutable: true, defaultDilutionMl: 2.5 };
const botoxNoDefault = { ...botox, defaultDilutionMl: null };
const dysport = { packSize: 300, openLifeHours: 24, sharedOpen: true, dilutable: true, defaultDilutionMl: 1.5 };
const filler = { packSize: 1, openLifeHours: 24 * 14, sharedOpen: false };
const booster = { packSize: 5, openLifeHours: 2, sharedOpen: false };
const lotA: SealedLot = { id: "A", lot: "A", quantity: 200, expiresAt: "2027-03-01" };
const lotB: SealedLot = { id: "B", lot: "B", quantity: 300, expiresAt: "2027-09-01" };
const box = (o: Partial<OpenBox>): OpenBox => ({
  id: "box1",
  batchId: "A",
  unitsLeft: 80,
  unitsTotal: 100,
  dilutionMl: 2.5,
  useBy: new Date(now.getTime() + 3_600_000),
  openedAt: new Date(now.getTime() - 3_600_000),
  patientId: null,
  ...o,
});
const base = { patientId: "p1", now, today };

describe("inventory cases: rules (INV-01..30)", () => {
  it("INV-01 first Botox patient of the day: a sealed vial from the lot expiring first is opened", () => {
    const p = planUnitUse({ ...base, product: botox, units: 20, open: [], lots: [lotB, lotA] });
    const s = p.steps[0]!;
    assert.ok(s.kind === "open" && s.batchId === "A" && s.size === 100 && s.units === 20 && !s.closes);
  });

  it("INV-02 the next patient shares the open vial instead of opening another", () => {
    const p = planUnitUse({ ...base, patientId: "p2", product: botox, units: 30, open: [box({})], lots: [lotA] });
    assert.deepEqual(p.steps, [{ kind: "take", containerId: "box1", batchId: "A", units: 30, closes: false }]);
  });

  it("INV-03 90 U with 50 U left: finish the open vial, open a new one for 40 U", () => {
    const p = planUnitUse({ ...base, product: botox, units: 90, open: [box({ unitsLeft: 50 })], lots: [lotA] });
    assert.equal(p.steps.length, 2);
    assert.ok(p.steps[0]!.kind === "take" && p.steps[0]!.closes);
    assert.ok(p.steps[1]!.kind === "open" && p.steps[1]!.units === 40);
  });

  it("INV-04 a vial opened past its 24 h: the rest is waste and a new vial is opened", () => {
    const p = planUnitUse({ ...base, product: botox, units: 20, open: [box({ unitsLeft: 40, useBy: new Date(now.getTime() - 1) })], lots: [lotA] });
    assert.deepEqual(p.steps[0], { kind: "expire", containerId: "box1", batchId: "A", waste: 40 });
    assert.equal(p.waste, 40);
  });

  it("INV-05 two open vials: the one expiring first is used first", () => {
    const p = planUnitUse({
      ...base,
      product: botox,
      units: 25,
      open: [box({ id: "late", unitsLeft: 100, useBy: new Date(now.getTime() + 72e6) }), box({ id: "soon", unitsLeft: 10, useBy: new Date(now.getTime() + 72e5) })],
      lots: [lotA],
    });
    assert.deepEqual(p.steps.map((s) => (s.kind === "take" ? s.containerId : s.kind)), ["soon", "late"]);
  });

  it("INV-06 a filler syringe opened for one patient is never given to another", () => {
    const p = planUnitUse({ ...base, patientId: "p2", product: filler, units: 1, open: [box({ id: "syr", unitsLeft: 0.2, unitsTotal: 1, patientId: "p1" })], lots: [{ id: "A", lot: "A", quantity: 5, expiresAt: null }] });
    assert.equal(p.steps[0]!.kind, "open");
  });

  it("INV-07 the same patient finishes her own syringe at the touch-up", () => {
    const p = planUnitUse({ ...base, product: filler, units: 0.2, open: [box({ id: "syr", unitsLeft: 0.2, unitsTotal: 1, patientId: "p1" })], lots: [] });
    assert.deepEqual(p.steps, [{ kind: "take", containerId: "syr", batchId: "A", units: 0.2, closes: true }]);
  });

  it("INV-08 a 5 ml ascorbic booster ampoule is opened for 1.6 ml and expires 2 h later", () => {
    const p = planUnitUse({ ...base, product: booster, units: 1.6, open: [], lots: [{ id: "A", lot: "A", quantity: 10, expiresAt: null }] });
    const s = p.steps[0]!;
    assert.ok(s.kind === "open" && s.size === 5 && s.units === 1.6);
    assert.equal(s.kind === "open" && s.useBy?.toISOString(), "2026-12-16T12:00:00.000Z");
  });

  it("INV-09 the same patient takes another 0.8 ml from her open ampoule", () => {
    const p = planUnitUse({ ...base, product: booster, units: 0.8, open: [box({ id: "amp", unitsLeft: 3.4, unitsTotal: 5, patientId: "p1" })], lots: [] });
    assert.deepEqual(p.steps, [{ kind: "take", containerId: "amp", batchId: "A", units: 0.8, closes: false }]);
  });

  it("INV-10 an expired lot is skipped and reported", () => {
    const p = planUnitUse({ ...base, product: botox, units: 20, open: [], lots: [{ id: "X", lot: "OLD", quantity: 100, expiresAt: "2026-12-01" }, lotA] });
    assert.deepEqual(p.expiredLotsSkipped, ["OLD"]);
    assert.equal(p.steps[0]!.kind === "open" && p.steps[0]!.batchId, "A");
  });

  it("INV-11 a lot with 50 U left gives a short vial, then the next lot is opened", () => {
    const p = planUnitUse({ ...base, product: botox, units: 70, open: [], lots: [{ id: "A", lot: "A", quantity: 50, expiresAt: "2027-01-01" }, lotB] });
    assert.deepEqual(p.steps.map((s) => (s.kind === "open" ? [s.batchId, s.size, s.units] : s.kind)), [["A", 50, 50], ["B", 100, 20]]);
  });

  it("INV-12 nothing left: the shortage is reported, the visit is not blocked", () => {
    assert.equal(planUnitUse({ ...base, product: botox, units: 40, open: [], lots: [] }).short, 40);
  });

  it("INV-13 zero or negative doses are refused", () => {
    assert.throws(() => planUnitUse({ ...base, product: botox, units: 0, open: [], lots: [] }), /invalid_quantity/);
    assert.throws(() => planUnitUse({ ...base, product: botox, units: -3, open: [], lots: [] }), /invalid_quantity/);
  });

  it("INV-14 a product without a pack size is not handled as a vial", () => {
    assert.throws(() => planUnitUse({ ...base, product: { packSize: null, openLifeHours: null, sharedOpen: true }, units: 1, open: [], lots: [] }), /not_unit_product/);
  });

  it("INV-15 Botox 100 U in 2.5 ml: 1 ml used = 40 U", () => {
    const p = planUnitUse({ ...base, product: botox, ml: 1, dilutionMl: 2.5, open: [], lots: [lotA] });
    assert.equal(p.units, 40);
    assert.ok(p.steps[0]!.kind === "open" && p.steps[0]!.dilutionMl === 2.5);
  });

  it("INV-16 the next patient uses 0.7 ml of the same vial = 28 U", () => {
    const p = planUnitUse({ ...base, patientId: "p2", product: botox, ml: 0.7, open: [box({ unitsLeft: 60 })], lots: [lotA] });
    assert.equal(p.units, 28);
    assert.deepEqual(p.steps, [{ kind: "take", containerId: "box1", batchId: "A", units: 28, closes: false }]);
  });

  it("INV-17 each vial converts with its own dilution: 2 ml vial = 50 U per ml", () => {
    const p = planUnitUse({ ...base, product: botox, ml: 0.5, open: [box({ unitsLeft: 100, dilutionMl: 2 })], lots: [lotA] });
    assert.equal(p.units, 25);
  });

  it("INV-18 ml with no dilution known at all asks the doctor for it", () => {
    assert.throws(() => planUnitUse({ ...base, product: botoxNoDefault, ml: 1, open: [], lots: [lotA] }), /dilution_required/);
  });

  it("INV-19 ml is refused for a product that is not reconstituted", () => {
    assert.throws(() => planUnitUse({ ...base, product: booster, ml: 1, open: [], lots: [] }), /not_dilutable/);
  });

  it("INV-20 the clinic's usual dilution is used when the doctor does not say", () => {
    const p = planUnitUse({ ...base, product: botox, ml: 0.5, open: [], lots: [lotA] });
    assert.equal(p.units, 20);
    assert.ok(p.steps[0]!.kind === "open" && p.steps[0]!.dilutionMl === 2.5);
  });

  it("INV-21 an impossible dilution (0 or 50 ml) is refused", () => {
    assert.throws(() => planUnitUse({ ...base, product: botox, ml: 1, dilutionMl: 0, open: [], lots: [lotA] }), /invalid_dilution/);
    assert.throws(() => planUnitUse({ ...base, product: botox, ml: 1, dilutionMl: 50, open: [], lots: [lotA] }), /invalid_dilution/);
  });

  it("INV-22 Dysport 300 U in 1.5 ml: 0.5 ml = 100 U", () => {
    const p = planUnitUse({ ...base, product: dysport, ml: 0.5, open: [], lots: [{ id: "D", lot: "D", quantity: 600, expiresAt: null }] });
    assert.equal(p.units, 100);
  });

  it("INV-23 1 ml across an old 2 ml vial (20 U left) and a new 2.5 ml vial = 20 + 24 U", () => {
    const p = planUnitUse({ ...base, product: botox, ml: 1, dilutionMl: 2.5, open: [box({ unitsLeft: 20, dilutionMl: 2 })], lots: [lotA] });
    assert.deepEqual(p.steps.map((s) => (s.kind === "open" || s.kind === "take" ? s.units : 0)), [20, 24]);
    assert.equal(p.units, 44);
  });

  it("INV-24 a short 50 U vial is reconstituted with half the saline (1.25 ml)", () => {
    const p = planUnitUse({ ...base, product: botox, ml: 1, dilutionMl: 2.5, open: [], lots: [{ id: "A", lot: "A", quantity: 50, expiresAt: null }] });
    const s = p.steps[0]!;
    assert.ok(s.kind === "open" && s.size === 50 && s.dilutionMl === 1.25 && s.units === 40);
  });

  it("INV-25 ml with nothing in stock: the shortage is counted in units through the dilution", () => {
    assert.equal(planUnitUse({ ...base, product: botox, ml: 0.5, dilutionMl: 2.5, open: [], lots: [] }).short, 20);
  });

  it("INV-26 what a dose cost: 32 U of a 6,000 vial = 1,920; 1.6 ml of a 1,500 ampoule = 480", () => {
    assert.equal(unitCost(6000, 100, 32), 1920);
    assert.equal(unitCost(1500, 5, 1.6), 480);
  });

  it("INV-27 450 U on hand = 4 sealed vials and 50 U", () => {
    assert.deepEqual(inPacks(450, 100), { packs: 4, loose: 50 });
  });

  it("INV-28 free stock = on hand minus what bookings hold", () => {
    assert.equal(availableStock(100, 60), 40);
    assert.equal(availableStock(10, 12.5), -2.5);
  });

  it("INV-29 the Botox case sheet adds up units per area for the deduction", () => {
    const t = CASE_SHEET_TEMPLATES.find((x) => x.key === "botox")!;
    const r = cleanCaseValues(t.sections, { consent: "on", areas: { Forehead: 10, Glabella: 20, "Crow's feet": 24 } });
    assert.equal(r.productUnits, 54);
  });

  it("INV-30 a vial whose use-by is exactly now counts as expired", () => {
    const p = planUnitUse({ ...base, product: botox, units: 10, open: [box({ useBy: now })], lots: [lotA] });
    assert.equal(p.steps[0]!.kind, "expire");
  });
});

const enabled = !!process.env.DATABASE_URL;

describe("inventory cases: in the clinic (INV-31..50)", { skip: !enabled }, () => {
  const orgId = newId("org");
  const p1 = newId("pat");
  const p2 = newId("pat");
  const botoxId = newId("prd");
  const gauzeId = newId("prd");
  const boosterId = newId("prd");
  const creamId = newId("prd");
  const anesId = newId("prd");
  const svcBotox = newId("svc");
  const svcDental = newId("svc");
  const dentalStore = newId("wh");

  const visit = async (patientId: string, serviceId: string, status: "booked" | "completed" = "booked") => {
    const id = newId("apt");
    await db.insert(appointment).values({ id, organizationId: orgId, patientId, serviceId, status, startsAt: new Date(Date.now() + 36e5), endsAt: new Date(Date.now() + 54e5) });
    return id;
  };
  const onHand = async (productId: string) => (await stockLevels(db, orgId)).find((l) => l.productId === productId)!.onHand;
  const openBoxes = (productId: string) => db.select().from(openContainer).where(and(eq(openContainer.productId, productId), isNull(openContainer.closedAt)));
  const tx = <T,>(f: Parameters<typeof db.transaction<T>>[0]) => db.transaction(f);

  before(async () => {
    await db.insert(organization).values({ id: orgId, name: "Inventory cases", slug: orgId });
    await db.insert(patient).values([
      { id: p1, organizationId: orgId, fullName: "Mona", phone: "0101" + Date.now() },
      { id: p2, organizationId: orgId, fullName: "Hala", phone: "0102" + Date.now() },
    ]);
    await db.insert(product).values([
      { id: botoxId, organizationId: orgId, name: "Botox 100U", unit: "U", packSize: "100", openLifeHours: 24, dilutable: true, defaultDilutionMl: "2.5", costPrice: "60", salePrice: "150" },
      { id: gauzeId, organizationId: orgId, name: "Gauze", unit: "piece", costPrice: "1", salePrice: "0" },
      { id: boosterId, organizationId: orgId, name: "Ascorbic booster 5ml", unit: "ml", packSize: "5", openLifeHours: 2, sharedOpen: false, costPrice: "300" },
      { id: creamId, organizationId: orgId, name: "Sunscreen", kind: "retail", unit: "tube", costPrice: "100", salePrice: "250" },
      { id: anesId, organizationId: orgId, name: "Anaesthetic carpule", unit: "carpule", costPrice: "8" },
    ]);
    await db.insert(service).values([
      { id: svcBotox, organizationId: orgId, nameAr: "بوتوكس", nameEn: "Botox", price: "3000", specialty: "aesthetics" },
      { id: svcDental, organizationId: orgId, nameAr: "حشو", nameEn: "Filling", price: "800", specialty: "dental" },
    ]);
    await db.insert(serviceConsumable).values([
      { serviceId: svcBotox, productId: botoxId, organizationId: orgId, quantity: "20" },
      { serviceId: svcBotox, productId: gauzeId, organizationId: orgId, quantity: "2" },
      { serviceId: svcDental, productId: anesId, organizationId: orgId, quantity: "1" },
    ]);
    await db.insert(warehouse).values({ id: dentalStore, organizationId: orgId, name: "Dental store", specialty: "dental" });
    await tx(async (t) => {
      await receiveStock(t, { organizationId: orgId, productId: gauzeId, quantity: 100, unitCost: 1 });
      await receiveStock(t, { organizationId: orgId, productId: boosterId, quantity: 10, unitCost: 60, lot: "ASC1", expiresAt: "2027-06-01" });
      await receiveStock(t, { organizationId: orgId, productId: creamId, quantity: 2, unitCost: 100 });
      await receiveStock(t, { organizationId: orgId, productId: anesId, warehouseId: dentalStore, quantity: 10, unitCost: 8 });
    });
  });

  after(async () => {
    await sql`delete from organization where id = ${orgId}`.catch(() => {});
    await sql.end();
  });

  it("INV-31 receiving 3 vials of Botox puts 300 U in stock", async () => {
    await tx((t) => receiveStock(t, { organizationId: orgId, productId: botoxId, quantity: 3 * 100, unitCost: 60, lot: "BTX1", expiresAt: "2027-06-01" }));
    assert.equal(await onHand(botoxId), 300);
  });

  let booked = "";
  it("INV-32 booking a Botox visit holds 20 U and 2 gauze (stock itself does not move)", async () => {
    booked = await visit(p1, svcBotox);
    const r = await reservedStock(db, orgId);
    assert.equal(r.get(botoxId)?.reserved, 20);
    assert.equal(r.get(gauzeId)?.reserved, 2);
    assert.equal(await onHand(botoxId), 300);
  });

  it("INV-33 booking more than is free warns the desk", async () => {
    await db.update(serviceConsumable).set({ quantity: "400" }).where(and(eq(serviceConsumable.serviceId, svcBotox), eq(serviceConsumable.productId, botoxId)));
    const short = await bookingStockCheck(db, orgId, svcBotox);
    assert.deepEqual(short.map((s) => s.productId), [botoxId]);
    await db.update(serviceConsumable).set({ quantity: "20" }).where(and(eq(serviceConsumable.serviceId, svcBotox), eq(serviceConsumable.productId, botoxId)));
    assert.deepEqual(await bookingStockCheck(db, orgId, svcBotox), []);
  });

  it("INV-34 cancelling the booking frees what it held", async () => {
    const id = await visit(p2, svcBotox);
    assert.equal((await reservedStock(db, orgId)).get(botoxId)?.reserved, 40);
    await changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: id, status: "cancelled", reason: "travel" });
    assert.equal((await reservedStock(db, orgId)).get(botoxId)?.reserved, 20);
  });

  it("INV-35 the doctor types 1 ml at 2.5 ml dilution: 40 U taken, the vial remembers its dilution", async () => {
    const r = await tx((t) => useProductUnits(t, { organizationId: orgId, productId: botoxId, ml: 1, dilutionMl: 2.5, patientId: p1, type: "consume", refType: "appointment", refId: booked }));
    assert.equal(r.units, 40);
    assert.equal(await onHand(botoxId), 260);
    const [b] = await openBoxes(botoxId);
    assert.deepEqual([Number(b!.unitsLeft), Number(b!.dilutionMl)], [60, 2.5]);
  });

  it("INV-36 once the doctor recorded Botox, the booking no longer holds Botox (gauze still held)", async () => {
    const r = await reservedStock(db, orgId);
    assert.equal(r.get(botoxId), undefined);
    assert.equal(r.get(gauzeId)?.reserved, 2);
  });

  it("INV-37 the doctor adds 3 extra gauze during the visit", async () => {
    await tx((t) => useProductUnits(t, { organizationId: orgId, productId: gauzeId, units: 3, patientId: p1, type: "consume", refType: "appointment", refId: booked }));
    assert.equal(await onHand(gauzeId), 97);
  });

  it("INV-38 completing the visit adds nothing on top of what the doctor recorded", async () => {
    await changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: booked, status: "completed" });
    assert.equal(await onHand(botoxId), 260);
    assert.equal(await onHand(gauzeId), 97);
    assert.equal((await reservedStock(db, orgId)).size, 0);
  });

  it("INV-39 the next patient gets 0.7 ml from the same vial = 28 U", async () => {
    const a = await visit(p2, svcBotox);
    const r = await tx((t) => useProductUnits(t, { organizationId: orgId, productId: botoxId, ml: 0.7, patientId: p2, type: "consume", refType: "appointment", refId: a }));
    assert.equal(r.units, 28);
    assert.equal(r.opened, 0);
    assert.equal(Number((await openBoxes(botoxId))[0]!.unitsLeft), 32);
  });

  let unitInvoice = "";
  it("INV-40 Botox billed per unit (10 U) comes out of the same open vial", async () => {
    const inv = await createInvoice(db, { organizationId: orgId, userId: null, patientId: p1, items: [{ kind: "product", refId: botoxId, quantity: 10 }] });
    unitInvoice = inv.id;
    assert.equal(inv.total, 1500);
    assert.equal(Number((await openBoxes(botoxId))[0]!.unitsLeft), 22);
  });

  it("INV-41 voiding that invoice gives the 10 U back to stock", async () => {
    const before = await onHand(botoxId);
    await voidInvoice(db, { organizationId: orgId, userId: null, invoiceId: unitInvoice, reason: "mistake" });
    assert.equal(await onHand(botoxId), before + 10);
  });

  it("INV-42 a Botox service sold at the desk without a visit takes its 20 U and 2 gauze", async () => {
    const b = await onHand(botoxId);
    await createInvoice(db, { organizationId: orgId, userId: null, patientId: p2, items: [{ kind: "service", refId: svcBotox }] });
    assert.equal(await onHand(botoxId), b - 20);
    assert.equal(await onHand(gauzeId), 95);
  });

  it("INV-43 paid in advance for a booked visit: nothing taken until the visit is completed", async () => {
    const a = await visit(p1, svcBotox);
    const b = await onHand(botoxId);
    await createInvoice(db, { organizationId: orgId, userId: null, patientId: p1, appointmentId: a, items: [{ kind: "service", refId: svcBotox }] });
    assert.equal(await onHand(botoxId), b);
    await changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: a, status: "completed" });
    assert.equal(await onHand(botoxId), b - 20);
  });

  it("INV-44 billing a visit that is already done does not take the materials twice", async () => {
    const a = await visit(p2, svcBotox);
    await changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: a, status: "completed" });
    const b = await onHand(botoxId);
    await createInvoice(db, { organizationId: orgId, userId: null, patientId: p2, appointmentId: a, items: [{ kind: "service", refId: svcBotox }] });
    assert.equal(await onHand(botoxId), b);
  });

  it("INV-45 a dental filling takes the anaesthetic from the dental store", async () => {
    const a = await visit(p1, svcDental);
    await changeAppointmentStatus(db, { organizationId: orgId, userId: null, appointmentId: a, status: "completed" });
    const [row] = await sql<{ q: number }[]>`select sum(quantity)::float as q from stock_batch where warehouse_id = ${dentalStore} and product_id = ${anesId}`;
    assert.equal(row!.q, 9);
  });

  it("INV-46 tomorrow the open Botox vial is past 24 h: the rest is booked as waste", async () => {
    const left = (await openBoxes(botoxId)).reduce((s, b) => s + Number(b.unitsLeft), 0);
    const before = await onHand(botoxId);
    const r = await tx((t) => expireOpenContainers(t, orgId, new Date(Date.now() + 25 * 36e5)));
    assert.equal(r.waste, left);
    assert.equal(await onHand(botoxId), before - left);
  });

  it("INV-47 a dropped vial is thrown away and its units are waste", async () => {
    await tx((t) => useProductUnits(t, { organizationId: orgId, productId: botoxId, units: 10, patientId: p1, type: "consume", refType: "appointment", refId: newId("apt") }));
    const [b] = await openBoxes(botoxId);
    const r = await tx((t) => discardContainer(t, { organizationId: orgId, containerId: b!.id, reason: "dropped" }));
    assert.equal(r.waste, 90);
    assert.equal((await openBoxes(botoxId)).length, 0);
  });

  it("INV-48 booster ampoules are per patient and wasted 2 h after opening", async () => {
    await tx((t) => useProductUnits(t, { organizationId: orgId, productId: boosterId, units: 1, patientId: p1, type: "consume", refType: "appointment", refId: newId("apt") }));
    await tx((t) => useProductUnits(t, { organizationId: orgId, productId: boosterId, units: 0.7, patientId: p2, type: "consume", refType: "appointment", refId: newId("apt") }));
    assert.equal((await openBoxes(boosterId)).length, 2);
    const r = await tx((t) => expireOpenContainers(t, orgId, new Date(Date.now() + 3 * 36e5)));
    assert.equal(r.waste, 8.3);
    assert.equal(await onHand(boosterId), 0);
  });

  it("INV-49 the case sheet corrects the visit's units up and down (24 -> 30 -> 26)", async () => {
    await tx((t) => receiveStock(t, { organizationId: orgId, productId: botoxId, quantity: 100, unitCost: 60, lot: "BTX2", expiresAt: "2027-08-01" }));
    const start = await onHand(botoxId);
    const a = await visit(p1, svcBotox);
    const set = (units: number) => tx((t) => setVisitProductUse(t, { organizationId: orgId, appointmentId: a, productId: botoxId, units, patientId: p1 }));
    assert.equal((await set(24)).change, 24);
    assert.equal((await set(30)).change, 6);
    assert.equal((await set(26)).change, -4);
    assert.equal(await onHand(botoxId), start - 26);
  });

  it("INV-50 a retail product can't be sold past stock, but a visit running out goes below zero", async () => {
    await assert.rejects(createInvoice(db, { organizationId: orgId, userId: null, patientId: p1, items: [{ kind: "product", refId: creamId, quantity: 3 }] }), /insufficient_stock/);
    const r = await tx((t) => useProductUnits(t, { organizationId: orgId, productId: boosterId, units: 2, patientId: p1, type: "consume", refType: "appointment", refId: newId("apt") }));
    assert.equal(r.short, 2);
    assert.equal(await onHand(boosterId), -2);
    assert.ok((await stockLevels(db, orgId)).find((l) => l.productId === boosterId)!.low);
  });
});
