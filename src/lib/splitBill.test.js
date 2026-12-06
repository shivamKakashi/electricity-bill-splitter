import { splitBill } from "./splitBill";

// October 2026 bill: taxes and charges come to 153.49, 0.49 above what's payable.
const bill = {
  netBilledUnits: 362, energyCharges: 2128, demandCharges: 165, electricityDuty: 108.64,
  excessDemandPenalty: 0, fppaSurcharge: -120.15, otherCharges: 0, payableAmount: 2281,
};
const round = (n) => Math.round(n * 100) / 100;
const house = (units, rooms) =>
  ["ground", "first", "second"].map((id, i) => ({ id, units: units[i], roomsInUse: rooms[i] }));
const byId = (r) => Object.fromEntries(r.floors.map((f) => [f.id, f]));

test("taxes and discount follow rooms in use: 2 / 2 / 1", () => {
  const r = splitBill(bill, house([100, 200, 40], [2, 2, 1]), 0);
  const f = byId(r);
  expect(f.ground.taxShare).toBeCloseTo((153.49 * 2) / 5, 2);
  expect(f.second.taxShare).toBeCloseTo(153.49 / 5, 2);
  expect(f.second.discount).toBeCloseTo(0.49 / 5, 2);
  // Water is still split equally.
  expect(round(f.ground.waterShare)).toBe(round(f.second.waterShare));
  expect(round(r.totalShares)).toBe(2281);
});

test("a vacant room moves its share of taxes to the rooms in use", () => {
  const r = splitBill(bill, house([100, 200, 40], [2, 1, 1]), 0);
  const f = byId(r);
  expect(f.ground.taxShare).toBeCloseTo((153.49 * 2) / 4, 2);
  expect(f.first.taxShare).toBeCloseTo(153.49 / 4, 2);
  expect(round(r.totalShares)).toBe(2281);
});

test("an empty floor pays nothing and the others share the whole bill", () => {
  const r = splitBill(bill, house([150, 200, 5], [2, 2, 0]), 0);
  const f = byId(r);
  expect(f.second.share).toBe(0);
  expect(f.second.occupied).toBe(false);
  // Its meter's 5 units fall to the shared water, split between the two occupied floors.
  expect(round(r.waterUnits)).toBe(12);
  expect(round(f.ground.waterShare)).toBe(round((12 * r.rate) / 2));
  expect(round(r.totalShares)).toBe(2281);
});

test("floors over the main meter: each pays its own units and the extra carries over", () => {
  const r = splitBill(bill, house([115, 219.3, 43.9], [2, 2, 1]), 0);
  expect(round(r.carryOutUnits)).toBe(16.2);
  expect(r.waterUnits).toBe(0);
  expect(round(r.totalShares)).toBe(round(2281 + 16.2 * r.rate));
});

test("carried units come off next month's water first, and the rest carries on", () => {
  const used = splitBill(bill, house([100, 200, 40], [2, 2, 1]), 16.2);
  expect(round(used.carryUsed)).toBe(16.2);
  expect(round(used.waterUnits)).toBe(5.8);

  const partly = splitBill(bill, house([120, 200, 40], [2, 2, 1]), 16.2);
  expect(round(partly.carryUsed)).toBe(2);
  expect(round(partly.carryOutUnits)).toBe(14.2);
});

test("any number of floors", () => {
  const floors = [1, 2, 3, 4].map((i) => ({ id: `f${i}`, units: 80, roomsInUse: i }));
  const r = splitBill(bill, floors, 0);
  expect(r.floors[3].taxShare).toBeCloseTo((153.49 * 4) / 10, 2);
  expect(round(r.totalShares)).toBe(2281);
});
