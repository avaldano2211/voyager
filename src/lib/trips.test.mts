import assert from "node:assert/strict";
import { test } from "node:test";
import {
  countdown,
  readTrip,
  routeLink,
  today,
  activitiesOn,
  activitiesOutside,
  amountToText,
  parseAmount,
  parseTrips,
  totalSpent,
  tripDays,
  validateTrip,
  type Trip,
} from "./trips.ts";
import { toCalendar } from "./calendar.ts";
import { suggestPacking } from "./packing.ts";
import { decodeTrip, encodeTrip, withoutCodes } from "./share.ts";
import { balances, settle } from "./split.ts";
import { exampleTrip } from "./example.ts";

// Exactly what the first version saved.
const old = {
  id: "1",
  name: "Lisboa",
  destination: "Portugal",
  start: "2027-03-27",
  end: "2027-03-29",
  currency: "EUR",
  budget: 50000,
  activities: [
    { id: "a", date: "2027-03-28", time: "", title: "Paseo" },
    { id: "b", date: "2027-03-28", time: "09:30", title: "Museo" },
    { id: "c", date: "2027-04-02", time: "", title: "Fuera" },
  ],
  expenses: [
    { id: "x", concept: "Tren", category: "Transporte", amount: 10 },
    { id: "y", concept: "Café", category: "Comida", amount: 20 },
  ],
};
const trip = readTrip(old)!;
const example: Trip = exampleTrip("ex", "2027-01-01");

test("tripDays includes both ends, across a clock change and a leap day", () => {
  assert.deepEqual(tripDays("2027-03-27", "2027-03-29"), [
    "2027-03-27",
    "2027-03-28",
    "2027-03-29",
  ]);
  assert.equal(tripDays("2028-02-28", "2028-03-01").length, 3);
  assert.deepEqual(tripDays("2027-03-02", "2027-03-01"), []);
});

test("validateTrip", () => {
  assert.equal(validateTrip(trip), null);
  assert.equal(validateTrip({ ...trip, end: trip.start }), null);
  assert.match(validateTrip({ ...trip, name: "  " })!, /nombre/);
  assert.match(validateTrip({ ...trip, start: "" })!, /fecha/);
  assert.match(validateTrip({ ...trip, start: "2027-02-31" })!, /fecha/);
  assert.match(validateTrip({ ...trip, end: "2027-03-01" })!, /antes/);
  assert.match(validateTrip({ ...trip, end: "2029-01-01" })!, /máximo/);
});

test("parseAmount reads comma and dot, and refuses ambiguous amounts", () => {
  assert.equal(parseAmount("12"), 1200);
  assert.equal(parseAmount("12,5"), 1250);
  assert.equal(parseAmount(" 12.05 "), 1205);
  for (const bad of ["", "1.234", "-5", "1e3", "abc"])
    assert.equal(parseAmount(bad), null, bad);
  assert.equal(parseAmount(amountToText(1205)), 1205);
});

test("totals and activities", () => {
  assert.equal(totalSpent(trip), 30);
  assert.deepEqual(activitiesOn(trip, "2027-03-28").map((a) => a.id), ["b", "a"]);
  assert.deepEqual(activitiesOutside(trip).map((a) => a.id), ["c"]);
});

test("parseTrips tells empty from damaged data", () => {
  assert.deepEqual(parseTrips(null), []);
  assert.deepEqual(parseTrips(JSON.stringify([example])), [example]);
  assert.equal(parseTrips("{"), null);
  assert.equal(parseTrips('[{"id":"1"}]'), null);
  assert.equal(parseTrips(JSON.stringify([{ ...trip, budget: "5" }])), null);
});

test("trips saved by the first version still open", () => {
  const [opened] = parseTrips(JSON.stringify([old]))!;
  assert.equal(opened.name, "Lisboa");
  assert.equal(opened.activities[0].place, "");
  assert.equal(opened.expenses[0].amount, 10);
  assert.deepEqual(opened.bookings, []);
});

test("readTrip refuses bad values and drops unknown fields", () => {
  assert.equal(readTrip({ ...old, scene: "toString" }), null);
  assert.equal(readTrip({ ...old, bookings: [{ id: "1" }] }), null);
  assert.equal(readTrip({ ...old, end: "2020-01-01" }), null);
  assert.equal("extra" in readTrip({ ...old, extra: 1 })!, false);
});

test("countdown before, during and after", () => {
  assert.equal(countdown(trip, "2027-03-17"), "Faltan 10 días");
  assert.equal(countdown(trip, "2027-03-26"), "Sales mañana");
  assert.equal(countdown(trip, "2027-03-28"), "Día 2 de 3");
  assert.equal(countdown(trip, "2027-03-30"), "Viaje terminado");
  assert.equal(today(new Date(2027, 0, 5, 23, 59)), "2027-01-05");
});

test("splitting expenses always adds up to zero and settles", () => {
  const people = ["a", "b", "c"].map((id) => ({ id, name: id }));
  const split = (expenses: Trip["expenses"]) => ({ ...trip, travelers: people, expenses });
  const spent = (amount: number, paidBy: string, sharedBy: string[] = []) => ({
    id: "1", concept: "", category: "Otros", amount, paidBy, sharedBy,
  });
  const uneven = split([spent(1000, "a"), spent(500, "b", ["b", "c"]), spent(99, "")]);
  assert.deepEqual([...balances(uneven).values()], [666, -83, -583]);
  assert.deepEqual(settle(uneven), [
    { from: "c", to: "a", amount: 583 },
    { from: "b", to: "a", amount: 83 },
  ]);
  assert.deepEqual(settle({ ...uneven, travelers: [] }), []);
  assert.equal([...balances(example).values()].reduce((a, b) => a + b), 0);
});

async function deflate(text: string) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return Buffer.from(await new Response(stream).arrayBuffer()).toString("base64url");
}

test("a shared link gives back the same trip, and damaged ones are refused", async () => {
  const code = await encodeTrip(example);
  assert.match(code, /^[\w-]+$/);
  assert.deepEqual(await decodeTrip(code), example);
  assert.equal(await decodeTrip(code.slice(0, -20)), null);
  assert.equal(await decodeTrip("%%%"), null);
  assert.ok(withoutCodes(example).bookings.every((b) => b.code === ""));
  const bomb = await encodeTrip({ ...example, notes: "a".repeat(1_900_000) });
  assert.notEqual(await decodeTrip(bomb), null);
  assert.equal(await decodeTrip(await deflate(JSON.stringify({ ...example, notes: "a".repeat(5_000_000) }))), null);
});

test("calendar file", () => {
  const file = toCalendar(
    { ...example, notes: "", activities: [{ ...example.activities[0], title: "Cena, baile; ñ".repeat(9) }] },
    new Date(0),
  );
  const lines = file.split("\r\n");
  assert.ok(lines.every((line) => new TextEncoder().encode(line).length <= 75));
  const whole = file.replaceAll("\r\n ", "");
  assert.match(whole, /SUMMARY:Cena\\, baile\\; ñ/);
  assert.match(whole, /DTSTART:20270122T103000\r\nDURATION:PT1H/);
  assert.match(whole, /DTSTART;VALUE=DATE:20270122\r\nDTEND;VALUE=DATE:20270126/);
  assert.equal(whole.match(/BEGIN:VEVENT/g)!.length, 5);
});

test("route and packing", () => {
  const url = new URL(routeLink(example.activities.slice(3, 6), example)!);
  assert.equal(url.searchParams.get("waypoints"), "Mosteiro dos Jerónimos, Lisboa, Portugal");
  assert.equal(routeLink(example.activities.slice(0, 2), example), null);
  assert.ok(suggestPacking("nieve", 20).includes("Camisetas (7)"));
});
