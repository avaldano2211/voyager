export const CURRENCIES = ["EUR", "USD", "PEN", "COP", "MXN", "GBP"] as const;
export const CATEGORIES = [
  "Transporte",
  "Alojamiento",
  "Comida",
  "Actividades",
  "Otros",
] as const;
export const SCENES = {
  playa: "Playa",
  ciudad: "Ciudad",
  montana: "Montaña",
  desierto: "Desierto",
  nieve: "Nieve",
  carretera: "Carretera",
} as const;
export const BOOKING_KINDS = {
  vuelo: "Vuelo",
  tren: "Tren o bus",
  hotel: "Alojamiento",
  coche: "Coche",
  otro: "Otra reserva",
} as const;
export const MAX_DAYS = 180;

export type SceneName = keyof typeof SCENES;
export type BookingKind = keyof typeof BOOKING_KINDS;

export type Activity = {
  id: string;
  date: string;
  time: string;
  title: string;
  place: string;
  notes: string;
};
export type Booking = {
  id: string;
  kind: BookingKind;
  title: string;
  code: string;
  /** May be empty when the date isn't known yet. */
  date: string;
  time: string;
  notes: string;
};
/** `amount` is in cents, to avoid rounding errors when adding up. */
export type Expense = {
  id: string;
  concept: string;
  category: string;
  amount: number;
  /** Traveler id, or empty when nobody was chosen. */
  paidBy: string;
  /** Traveler ids. Empty means everyone. */
  sharedBy: string[];
};
export type PackingItem = { id: string; text: string; done: boolean };
export type Traveler = { id: string; name: string };
export type TripDetails = {
  name: string;
  destination: string;
  /** Dates are plain YYYY-MM-DD strings, with no time zone. */
  start: string;
  end: string;
  currency: string;
  /** In cents. 0 means that no budget was set. */
  budget: number;
  scene: SceneName;
};
export type TripLists = {
  activities: Activity[];
  bookings: Booking[];
  expenses: Expense[];
  packing: PackingItem[];
  travelers: Traveler[];
};
export type Trip = TripDetails & TripLists & { id: string; notes: string };

const DAY = 86_400_000;

function toUtc(date: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const ms = Date.parse(`${date}T00:00:00Z`);
  // Date.parse rolls some impossible dates over (31 February): reject them.
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(date)
    ? ms
    : NaN;
}

export const isDate = (date: string) => !Number.isNaN(toUtc(date));

export function addDays(date: string, days: number): string {
  return new Date(toUtc(date) + days * DAY).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return (toUtc(to) - toUtc(from)) / DAY;
}

/** Today in the person's own time zone. */
export function today(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function tripDays(start: string, end: string): string[] {
  const from = toUtc(start);
  const to = toUtc(end);
  if (Number.isNaN(from) || Number.isNaN(to) || to < from) return [];
  const count = Math.min((to - from) / DAY + 1, MAX_DAYS);
  return Array.from({ length: count }, (_, i) =>
    new Date(from + i * DAY).toISOString().slice(0, 10),
  );
}

export type Phase = "upcoming" | "current" | "past";

export function phase(trip: TripDetails, now: string): Phase {
  if (now < trip.start) return "upcoming";
  return now > trip.end ? "past" : "current";
}

export function countdown(trip: TripDetails, now: string): string {
  switch (phase(trip, now)) {
    case "upcoming": {
      const days = daysBetween(now, trip.start);
      return days === 1 ? "Sales mañana" : `Faltan ${days} días`;
    }
    case "current":
      return `Día ${daysBetween(trip.start, now) + 1} de ${daysBetween(trip.start, trip.end) + 1}`;
    case "past":
      return "Viaje terminado";
  }
}

/** Returns a message for the person, or null when the details are valid. */
export function validateTrip(trip: TripDetails): string | null {
  if (!trip.name.trim()) return "Ponle un nombre al viaje.";
  const from = toUtc(trip.start);
  const to = toUtc(trip.end);
  if (Number.isNaN(from) || Number.isNaN(to))
    return "Elige la fecha de ida y la de vuelta.";
  if (to < from) return "La vuelta no puede ser antes de la ida.";
  if ((to - from) / DAY + 1 > MAX_DAYS)
    return `El viaje puede durar ${MAX_DAYS} días como máximo.`;
  return null;
}

/**
 * Reads "12", "12,5" or "12.50" as cents. Anything else is null: "1.234" could
 * mean two different amounts, so it is refused instead of guessed.
 */
export function parseAmount(text: string): number | null {
  const match = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

export function amountToText(cents: number): string {
  return cents % 100 === 0
    ? String(cents / 100)
    : (cents / 100).toFixed(2).replace(".", ",");
}

export function totalSpent(trip: Trip): number {
  return trip.expenses.reduce((sum, expense) => sum + expense.amount, 0);
}

/** Spending per category, largest first, without the empty ones. */
export function spentByCategory(trip: Trip): { category: string; amount: number }[] {
  const totals = new Map<string, number>();
  for (const { category, amount } of trip.expenses)
    totals.set(category, (totals.get(category) ?? 0) + amount);
  return [...totals]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function byDateAndTime<T extends { date: string; time: string }>(a: T, b: T) {
  // Entries with no date or no time go last.
  const key = (x: T) => `${x.date || "9999"} ${x.time || "99"}`;
  return key(a).localeCompare(key(b));
}

export function activitiesOn(trip: Trip, date: string): Activity[] {
  return trip.activities.filter((a) => a.date === date).sort(byDateAndTime);
}

/** Activities left outside the trip after its dates were changed. */
export function activitiesOutside(trip: Trip): Activity[] {
  return trip.activities
    .filter((a) => a.date < trip.start || a.date > trip.end)
    .sort(byDateAndTime);
}

export function formatMoney(cents: number, currency: string): string {
  return new Intl.NumberFormat("es", { style: "currency", currency }).format(
    cents / 100,
  );
}

export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
): string {
  return new Intl.DateTimeFormat("es", { ...options, timeZone: "UTC" }).format(
    toUtc(date),
  );
}

export function formatRange(start: string, end: string): string {
  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).formatRange(toUtc(start), toUtc(end));
}

/** A place as typed, plus the destination so that the map finds the right one. */
export const near = (place: string, trip: TripDetails) =>
  trip.destination ? `${place}, ${trip.destination}` : place;

export function mapLink(query: string): string {
  return `https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query })}`;
}

/** Directions through the places of a day, or null when there are fewer than two. */
export function routeLink(activities: Activity[], trip: TripDetails): string | null {
  // Google Maps takes nine stops at most between the start and the end.
  const places = activities
    .filter((a) => a.place)
    .slice(0, 11)
    .map((a) => near(a.place, trip));
  if (places.length < 2) return null;
  const params = new URLSearchParams({
    api: "1",
    origin: places[0],
    destination: places[places.length - 1],
  });
  if (places.length > 2) params.set("waypoints", places.slice(1, -1).join("|"));
  return `https://www.google.com/maps/dir/?${params}`;
}

type Raw = Record<string, unknown>;
const isRecord = (value: unknown): value is Raw =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isCents = (value: unknown): value is number =>
  Number.isSafeInteger(value) && Number(value) >= 0;
const isTime = (time: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

class Invalid extends Error {}

function text(raw: Raw, key: string, fallback?: string): string {
  const value = raw[key] ?? fallback;
  if (typeof value !== "string") throw new Invalid(key);
  return value;
}
function list<T>(raw: Raw, key: string, read: (item: Raw) => T, required = false): T[] {
  const value = raw[key] ?? (required ? undefined : []);
  if (!Array.isArray(value) || !value.every(isRecord)) throw new Invalid(key);
  return value.map(read);
}
function check(ok: boolean, what: string) {
  if (!ok) throw new Invalid(what);
}

/**
 * Builds a trip from saved or shared data, keeping only the fields we know.
 * Fields added after the first version are optional, so older trips still open.
 * Returns null when the data is not a valid trip.
 */
export function readTrip(value: unknown): Trip | null {
  if (!isRecord(value)) return null;
  try {
    const scene = value.scene ?? "ciudad";
    const currency = text(value, "currency");
    const budget = value.budget;
    check(Object.hasOwn(SCENES, String(scene)), "scene");
    check((CURRENCIES as readonly string[]).includes(currency), "currency");
    if (!isCents(budget)) throw new Invalid("budget");
    const trip: Trip = {
      id: text(value, "id"),
      name: text(value, "name"),
      destination: text(value, "destination"),
      start: text(value, "start"),
      end: text(value, "end"),
      currency,
      budget,
      scene: scene as SceneName,
      notes: text(value, "notes", ""),
      activities: list(
        value,
        "activities",
        (raw) => {
          const item = {
            id: text(raw, "id"),
            date: text(raw, "date"),
            time: text(raw, "time"),
            title: text(raw, "title"),
            place: text(raw, "place", ""),
            notes: text(raw, "notes", ""),
          };
          check(isDate(item.date), "activity date");
          check(!item.time || isTime(item.time), "activity time");
          return item;
        },
        true,
      ),
      bookings: list(value, "bookings", (raw) => {
        const kind = text(raw, "kind");
        const item = {
          id: text(raw, "id"),
          kind: kind as BookingKind,
          title: text(raw, "title"),
          code: text(raw, "code"),
          date: text(raw, "date"),
          time: text(raw, "time"),
          notes: text(raw, "notes"),
        };
        check(Object.hasOwn(BOOKING_KINDS, kind), "booking kind");
        check(!item.date || isDate(item.date), "booking date");
        check(!item.time || isTime(item.time), "booking time");
        return item;
      }),
      expenses: list(
        value,
        "expenses",
        (raw) => {
          const { amount } = raw;
          const sharedBy = raw.sharedBy ?? [];
          if (!isCents(amount)) throw new Invalid("amount");
          if (
            !Array.isArray(sharedBy) ||
            !sharedBy.every((id): id is string => typeof id === "string")
          )
            throw new Invalid("sharedBy");
          return {
            id: text(raw, "id"),
            concept: text(raw, "concept"),
            category: text(raw, "category"),
            amount,
            paidBy: text(raw, "paidBy", ""),
            sharedBy,
          };
        },
        true,
      ),
      packing: list(value, "packing", (raw) => ({
        id: text(raw, "id"),
        text: text(raw, "text"),
        done: raw.done === true,
      })),
      travelers: list(value, "travelers", (raw) => ({
        id: text(raw, "id"),
        name: text(raw, "name"),
      })),
    };
    return validateTrip(trip) === null ? trip : null;
  } catch (error) {
    if (error instanceof Invalid) return null;
    throw error;
  }
}

/** Reads saved trips. Returns null when the saved data can't be understood. */
export function parseTrips(raw: string | null): Trip[] | null {
  if (raw === null) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(data)) return null;
  const trips = data.map(readTrip);
  return trips.every((trip) => trip !== null) ? trips : null;
}
