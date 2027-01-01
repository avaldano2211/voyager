"use client";

import { useSyncExternalStore } from "react";
import { showToast } from "./toast";
import { parseTrips, type Trip, type TripLists } from "./trips";

export const SAVE_ERROR =
  "No se ha podido guardar en este navegador. Puede que no quede espacio o que el guardado esté bloqueado.";

// Trips live only in this browser. To move them to a server later, this is the
// one file to replace.
const KEY = "voyager.trips";
const listeners = new Set<() => void>();

type Snapshot = { trips: Trip[]; status: "loading" | "ready" | "unreadable" };
const LOADING: Snapshot = { trips: [], status: "loading" };
let lastRaw: string | null | undefined;
let snapshot: Snapshot = LOADING;

function read(): Snapshot {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    if (snapshot.status !== "unreadable")
      snapshot = { trips: [], status: "unreadable" };
    return snapshot;
  }
  if (raw !== lastRaw || snapshot === LOADING) {
    lastRaw = raw;
    const trips = parseTrips(raw);
    snapshot = trips
      ? { trips, status: "ready" }
      : { trips: [], status: "unreadable" };
  }
  return snapshot;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useTrips(): Snapshot {
  return useSyncExternalStore(subscribe, read, () => LOADING);
}

/** Returns false when nothing was saved. Never writes over unreadable data. */
function write(change: (trips: Trip[]) => Trip[]): boolean {
  // Read again first, so that a change made in another tab isn't lost.
  const current = read();
  if (current.status !== "ready") return false;
  try {
    localStorage.setItem(KEY, JSON.stringify(change(current.trips)));
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

export const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

export const addTrips = (added: Trip[]) => write((trips) => [...trips, ...added]);
export const updateTrip = (id: string, change: (trip: Trip) => Trip) =>
  write((trips) => trips.map((trip) => (trip.id === id ? change(trip) : trip)));

export function deleteTrip(trip: Trip): boolean {
  const saved = write((trips) => trips.filter((t) => t.id !== trip.id));
  if (saved)
    showToast(`«${trip.name}» borrado`, () => {
      const restored = write((trips) =>
        trips.some((t) => t.id === trip.id) ? trips : [...trips, trip],
      );
      if (!restored) showToast(SAVE_ERROR);
    });
  return saved;
}

type Key = keyof TripLists;
type Item<K extends Key> = TripLists[K][number];

/** Adds the item, or replaces the one with the same id. */
export function saveItem<K extends Key>(tripId: string, key: K, item: Item<K>): boolean {
  return updateTrip(tripId, (trip) => {
    const items = trip[key] as Item<K>[];
    const exists = items.some((other) => other.id === item.id);
    return {
      ...trip,
      [key]: exists
        ? items.map((other) => (other.id === item.id ? item : other))
        : [...items, item],
    };
  });
}

/** Removes the item at once and offers to undo it. */
export function removeItem<K extends Key>(
  tripId: string,
  key: K,
  item: Item<K>,
  label: string,
) {
  let index = -1;
  const saved = updateTrip(tripId, (trip) => {
    const items = trip[key] as Item<K>[];
    index = items.findIndex((other) => other.id === item.id);
    return { ...trip, [key]: items.filter((other) => other.id !== item.id) };
  });
  if (!saved) return showToast(SAVE_ERROR);
  showToast(`«${label}» quitado`, () => {
    const restored = updateTrip(tripId, (trip) => {
      const items = (trip[key] as Item<K>[]).filter((other) => other.id !== item.id);
      items.splice(index < 0 ? items.length : index, 0, item);
      return { ...trip, [key]: items };
    });
    if (!restored) showToast(SAVE_ERROR);
  });
}
