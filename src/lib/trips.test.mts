import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  countdown,
  near,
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
  webAddress,
  type Trip,
} from "./trips.ts";
import { airportOf, readAirports, searchAirports } from "./airports.ts";
import { readFlights, readHotels, readMaps, readQuery, serpParams } from "./live.ts";
import { distance, readAreas, readElements, regionOf } from "./places.ts";
import { flightLinks } from "./providers.ts";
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
  assert.equal(url.searchParams.get("waypoints"), "Mosteiro dos Jerónimos, Lisboa");
  assert.equal(routeLink(example.activities.slice(0, 2), example), null);
  const typed = { place: "Museo", spot: null };
  assert.equal(near(typed, example), "Museo, Lisboa, Portugal");
  assert.equal(near({ ...typed, kind: "vuelo" }, example), "Museo");
  assert.ok(suggestPacking("nieve", 20).includes("Camisetas (7)"));
});

test("places keep a valid spot and only normal web links", () => {
  const booking = {
    id: "b", kind: "restaurante", title: "Bar", code: "", date: "", time: "", notes: "",
    place: "Bar, Lisboa", spot: { lat: 38.7, lon: -9.1, extra: 1 }, link: "javascript:alert(1)",
  };
  const read = (b: object) => readTrip({ ...old, bookings: [b] })?.bookings[0];
  assert.deepEqual(read(booking)!.spot, { lat: 38.7, lon: -9.1 });
  assert.equal(read(booking)!.link, "");
  assert.equal(read({ ...booking, spot: { lat: 200, lon: 0 } }), undefined);
  assert.equal(trip.activities[0].spot, null);
  assert.equal(webAddress("www.hotel.com/a b"), "https://www.hotel.com/a%20b");
  for (const bad of ["", "JAVASCRIPT:x", "data:text/html,x", "http://"]) assert.equal(webAddress(bad), "");
  const shared = withoutCodes(readTrip({ ...old, bookings: [{ ...booking, link: "https://x.com/?token=1" }] })!);
  assert.equal(shared.bookings[0].link, "");
});

const airports = readAirports(JSON.parse(readFileSync("public/airports.json", "utf8")));

test("airports are found in Spanish, by code, city or country", () => {
  const first = (text: string) => searchAirports(airports, text)[0]?.code;
  const all = (text: string) => searchAirports(airports, text).map((a) => a.code);
  assert.equal(first("gig"), "GIG");
  assert.ok(all("Río de Janeiro").includes("GIG"));
  assert.ok(all("nueva york").includes("JFK"));
  assert.ok(all("Londres").includes("LHR"));
  assert.ok(all("milán").includes("MXP"));
  assert.ok(all("brasil").length > 3);
  assert.equal(first("Guayaquil"), "GYE");
  assert.deepEqual(searchAirports(airports, "x"), []);
  assert.equal(airportOf(airports, "Lisboa, Portugal")?.code, "LIS");
  assert.equal(airportOf(airports, "Brasil"), null);
  assert.equal(airportOf(airports, ""), null);
});

test("areas as large as a country are refused", () => {
  const rio = { display_name: "Rio, Brasil", lat: "-22.9", lon: "-43.2", boundingbox: ["-23.1", "-22.7", "-43.8", "-43.1"] as [string, string, string, string], address: { country_code: "br" } };
  assert.deepEqual(readAreas([rio, rio]), [{ name: "Rio, Brasil", city: "Rio", lat: -22.9, lon: -43.2, country: "br" }]);
  assert.equal(readAreas([{ ...rio, boundingbox: ["-33", "5", "-74", "-28"] }]), null);
  assert.deepEqual(readAreas([]), []);
  assert.deepEqual(["br", "es", "us", "ec", "jp", "xx"].map(regionOf), ["sa", "eu", "na", "sa", "as", undefined]);
});

test("map places: duplicates, unsafe links and order", () => {
  const at = { lat: 0, lon: 0 };
  const node = (id: number, lat: number, tags: Record<string, string>) => ({ type: "node", id, lat, lon: 0, tags });
  const found = readElements(
    [
      node(1, 0.01, { name: "Museo", tourism: "museum", wikidata: "Q1", website: "javascript:x" }),
      node(2, 0.001, { name: "Mirador", tourism: "viewpoint" }),
      node(3, 0.0101, { name: "Museo", tourism: "museum" }),
      node(4, 0, { tourism: "museum" }),
    ],
    "visitas",
    at,
  );
  assert.deepEqual(found.map((p) => p.name), ["Museo", "Mirador"]);
  assert.equal(found[0].website, "");
  const [food] = readElements([node(5, 0, { name: "Sol", amenity: "restaurant", cuisine: "pizza;italian" })], "restaurantes", at);
  assert.equal(food.detail, "Restaurante, pizza, italiana");
  assert.ok(Math.abs(distance({ lat: 40.4168, lon: -3.7038 }, { lat: 41.3874, lon: 2.1686 }) - 505) < 5);
});

test("search links", () => {
  const q = { from: "GYE", to: "GIG", depart: "2027-04-11", back: "2027-04-16", adults: 2, currency: "USD" };
  const [google, sky, kayak] = flightLinks(q).map((l) => l.url);
  assert.match(google, /q=Flights\+from\+GYE\+to\+GIG\+on\+2027-04-11\+through\+2027-04-16/);
  assert.match(sky, /\/gye\/gig\/270411\/270416\/\?adultsv2=2$/);
  assert.match(kayak, /GYE-GIG\/2027-04-11\/2027-04-16\/2adults$/);
  assert.match(flightLinks({ ...q, back: "" })[1].url, /\/270411\/\?/);
});

test("live queries are checked before they are paid for", () => {
  const flight = { kind: "vuelos", from: "GYE", to: "GIG", depart: "2027-04-11", back: "", adults: 1, currency: "USD" };
  assert.deepEqual(readQuery({ ...flight, api_key: "x" }), flight);
  for (const bad of [{ from: "GYE,GIG" }, { to: "GYE" }, { depart: "x" }, { back: "2027-04-10" }, { adults: 10 }, { currency: "usd" }])
    assert.equal(readQuery({ ...flight, ...bad }), null);
  assert.equal(readQuery(null), null);
  assert.equal(readQuery({ kind: "restaurantes", lat: 100, lon: 0 }), null);
  assert.equal(serpParams(flight as Parameters<typeof serpParams>[0]).type, "2");
});

test("live answers, also when fields are missing", () => {
  const { flights } = readFlights({
    best_flights: [{
      flights: [
        { departure_airport: { id: "GYE", time: "2027-04-11 08:00" }, arrival_airport: { id: "BOG" }, airline: "A", flight_number: "A 1" },
        { departure_airport: { id: "BOG" }, arrival_airport: { id: "GIG", time: "2027-04-12 01:00" }, airline: "A", flight_number: "A 2" },
      ],
      layovers: [{ id: "BOG" }], total_duration: 600, price: 450,
    }],
    other_flights: [{}],
  });
  assert.equal(flights!.length, 1);
  assert.deepEqual([flights![0].airlines, flights![0].to, flights![0].stops, flights![0].price], ["A", "GIG", ["BOG"], 450]);
  assert.deepEqual(readFlights({ error: "x" }).flights, []);
  const hotel = readHotels({ properties: [{ name: "Sol", gps_coordinates: { latitude: 1, longitude: 2 }, rate_per_night: { lowest: "$50" }, link: "javascript:x" }, { name: "Sin mapa" }] }).places!;
  assert.deepEqual([hotel.length, hotel[0].price, hotel[0].website], [1, "$50 por noche", ""]);
  assert.equal(readMaps({ local_results: [{ title: "Bar", gps_coordinates: { latitude: 1, longitude: 2 }, rating: 4.5, reviews: 10 }] }).places![0].rating, 4.5);
});
