export const CURRENCIES = ["EUR", "USD", "PEN", "COP", "MXN", "GBP"] as const;
export const CATEGORIES = [
  "Transporte",
  "Alojamiento",
  "Comida",
  "Actividades",
  "Otros",
] as const;
export const MAX_DAYS = 180;

export type Activity = { id: string; date: string; time: string; title: string };
/** `amount` is in cents, to avoid rounding errors when adding up. */
export type Expense = {
  id: string;
  concept: string;
  category: string;
  amount: number;
};
export type TripDetails = {
  name: string;
  destination: string;
  /** Dates are plain YYYY-MM-DD strings, with no time zone. */
  start: string;
  end: string;
  currency: string;
  /** In cents. 0 means that no budget was set. */
  budget: number;
};
export type Trip = TripDetails & {
  id: string;
  activities: Activity[];
  expenses: Expense[];
};

const DAY = 86_400_000;

function toUtc(date: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const ms = Date.parse(`${date}T00:00:00Z`);
  // Date.parse rolls some impossible dates over (31 February): reject them.
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(date)
    ? ms
    : NaN;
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

export function activitiesOn(trip: Trip, date: string): Activity[] {
  // Activities with no time go last.
  return trip.activities
    .filter((a) => a.date === date)
    .sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
}

/** Activities left outside the trip after its dates were changed. */
export function activitiesOutside(trip: Trip): Activity[] {
  return trip.activities
    .filter((a) => a.date < trip.start || a.date > trip.end)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
const hasStrings = (value: Record<string, unknown>, keys: string[]) =>
  keys.every((key) => typeof value[key] === "string");
const isCents = (value: unknown) => Number.isSafeInteger(value) && Number(value) >= 0;

function isTrip(value: unknown): value is Trip {
  return (
    isRecord(value) &&
    hasStrings(value, ["id", "name", "destination", "start", "end"]) &&
    !Number.isNaN(toUtc(value.start as string)) &&
    !Number.isNaN(toUtc(value.end as string)) &&
    (CURRENCIES as readonly unknown[]).includes(value.currency) &&
    isCents(value.budget) &&
    Array.isArray(value.activities) &&
    value.activities.every(
      (a) =>
        isRecord(a) &&
        hasStrings(a, ["id", "date", "time", "title"]) &&
        !Number.isNaN(toUtc(a.date as string)),
    ) &&
    Array.isArray(value.expenses) &&
    value.expenses.every(
      (e) =>
        isRecord(e) &&
        hasStrings(e, ["id", "concept", "category"]) &&
        isCents(e.amount),
    )
  );
}

/** Reads saved trips. Returns null when the saved data can't be understood. */
export function parseTrips(raw: string | null): Trip[] | null {
  if (raw === null) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) && data.every(isTrip) ? data : null;
  } catch {
    return null;
  }
}
