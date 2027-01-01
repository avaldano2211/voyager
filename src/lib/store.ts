"use client";

import { useSyncExternalStore } from "react";
import { parseTrips, type Trip } from "./trips";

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

export const addTrip = (trip: Trip) => write((trips) => [...trips, trip]);
export const deleteTrip = (id: string) =>
  write((trips) => trips.filter((trip) => trip.id !== id));
export const updateTrip = (id: string, change: (trip: Trip) => Trip) =>
  write((trips) => trips.map((trip) => (trip.id === id ? change(trip) : trip)));
