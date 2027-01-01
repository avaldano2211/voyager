import assert from "node:assert/strict";
import { test } from "node:test";
import {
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

const trip: Trip = {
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
  assert.deepEqual(parseTrips(JSON.stringify([trip])), [trip]);
  assert.equal(parseTrips("{"), null);
  assert.equal(parseTrips('[{"id":"1"}]'), null);
  assert.equal(parseTrips(JSON.stringify([{ ...trip, budget: "5" }])), null);
});
