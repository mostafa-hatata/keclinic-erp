import { test } from "node:test";
import assert from "node:assert/strict";
import { MIN_PEERS, compareMetric, comparePrices, normCity, occupancy, openMinutes, peerGroup, percentile, positionOf, type ClinicNumbers } from "./benchmarks";

const clinic = (orgId: string, over: Partial<ClinicNumbers> = {}): ClinicNumbers => ({
  orgId,
  country: "EG",
  city: "cairo",
  specialty: "dental",
  values: {},
  prices: {},
  ...over,
});

test("percentile interpolates and median of even list is the middle", () => {
  assert.equal(percentile([1, 2, 3, 4], 0.5), 2.5);
  assert.equal(percentile([10], 0.75), 10);
  assert.equal(percentile([5, 1, 3], 0.5), 3);
});

test("peer group never includes the clinic itself and needs MIN_PEERS others", () => {
  const me = clinic("me");
  const four = Array.from({ length: MIN_PEERS - 1 }, (_, i) => clinic(`c${i}`));
  assert.equal(peerGroup(me, [me, ...four]), null);
  const five = [...four, clinic("c9")];
  const g = peerGroup(me, [me, ...five]);
  assert.equal(g?.scope, "city");
  assert.ok(!g!.peers.some((p) => p.orgId === "me"));
});

test("falls back to the whole country when the city is too small, never across countries or specialties", () => {
  const me = clinic("me");
  const peers = [
    clinic("a"), clinic("b"),
    clinic("c", { city: "alex" }), clinic("d", { city: "giza" }), clinic("e", { city: null }),
    clinic("sa", { country: "SA" }), clinic("derm", { specialty: "dermatology" }),
  ];
  const g = peerGroup(me, [me, ...peers]);
  assert.equal(g?.scope, "country");
  assert.deepEqual(g!.peers.map((p) => p.orgId).sort(), ["a", "b", "c", "d", "e"]);
  assert.equal(peerGroup(clinic("x", { specialty: null }), peers), null);
});

test("clinics with too little activity are not counted as peers", () => {
  const me = clinic("me");
  const peers = Array.from({ length: MIN_PEERS }, (_, i) => clinic(`p${i}`, { eligible: i > 0 }));
  assert.equal(peerGroup(me, [me, ...peers]), null);
});

test("a metric is hidden when fewer than MIN_PEERS peers have a value", () => {
  const me = clinic("me", { values: { occupancy: 0.6 } });
  const peers = [0.5, 0.7, 0.4, null, 0.8].map((v, i) => clinic(`p${i}`, { values: { occupancy: v } }));
  assert.equal(compareMetric(me, peers, "occupancy"), null);
  peers.push(clinic("p9", { values: { occupancy: 0.9 } }));
  const c = compareMetric(me, peers, "occupancy")!;
  assert.equal(c.peers, 5);
  assert.equal(c.median, 0.7);
  assert.equal(c.position, "below");
});

test("for no-shows, lower is better and top is the 25th percentile", () => {
  const me = clinic("me", { values: { noShowRate: 0.05 } });
  const peers = [0.1, 0.2, 0.15, 0.12, 0.3].map((v, i) => clinic(`p${i}`, { values: { noShowRate: v } }));
  const c = compareMetric(me, peers, "noShowRate")!;
  assert.equal(c.position, "above");
  assert.ok(c.top < c.median);
});

test("positionOf treats values within 5% of the median as the same", () => {
  assert.equal(positionOf(102, 100, false), "same");
  assert.equal(positionOf(120, 100, false), "above");
  assert.equal(positionOf(null, 100, false), null);
});

test("prices compare only services that MIN_PEERS peers also offer", () => {
  const me = clinic("me", { prices: { botox: 3000, rare: 100 } });
  const peers = [2000, 2500, 2600, 2800, 3500].map((v, i) => clinic(`p${i}`, { prices: { botox: v, rare: i === 0 ? 90 : 0 } }));
  const out = comparePrices(me, peers);
  assert.equal(out.length, 1);
  assert.equal(out[0]!.service, "botox");
  assert.equal(out[0]!.median, 2600);
  assert.equal(out[0]!.position, "above");
});

test("open minutes and occupancy", () => {
  const hours = { sat: { open: "10:00", close: "18:00" }, sun: { open: "20:00", close: "02:00" } };
  const days = [{ weekday: "sat" }, { weekday: "sun" }, { weekday: "fri" }];
  assert.equal(openMinutes(hours, days, 2), (480 + 360) * 2);
  assert.equal(openMinutes(undefined, days, 2), 0);
  assert.equal(occupancy(420, 840), 0.5);
  assert.equal(occupancy(5000, 840), 1);
  assert.equal(occupancy(10, 0), null);
});

test("city names are normalised", () => {
  assert.equal(normCity("  New   Cairo "), "new cairo");
  assert.equal(normCity(""), null);
});
