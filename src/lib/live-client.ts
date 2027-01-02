import { useSyncExternalStore } from "react";
import type { LiveAnswer, LiveQuery } from "./live.ts";
import { SearchError } from "./places.ts";

// The access code is kept apart from the trips so that it never ends up in a
// shared link or in a backup.
const KEY = "voyager.clave";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
function readCode(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}
export function saveCode(code: string) {
  try {
    if (code) localStorage.setItem(KEY, code);
    else localStorage.removeItem(KEY);
  } catch {
    // Without storage, live prices just stay off.
  }
  listeners.forEach((listener) => listener());
}
export const useCode = () => useSyncExternalStore(subscribe, readCode, () => "");

const answers = new Map<string, LiveAnswer>();

export async function searchLive(query: LiveQuery, code: string): Promise<LiveAnswer> {
  const body = JSON.stringify(query);
  // Each search is paid, so the same one is not asked for twice.
  const saved = answers.get(body);
  if (saved) return saved;
  let response: Response;
  let data: LiveAnswer & { message?: string };
  try {
    response = await fetch("/api/buscar", {
      method: "POST",
      headers: { "content-type": "application/json", "x-voyager-clave": encodeURIComponent(code) },
      body,
    });
    data = await response.json();
  } catch {
    throw new SearchError("No hay conexión con el servicio de precios.");
  }
  if (response.status === 401) saveCode("");
  if (!response.ok) throw new SearchError(data.message ?? "No se han podido ver los precios.");
  answers.set(body, data);
  return data;
}

let status: Promise<boolean> | undefined;

/** Whether the site has live prices set up. */
export function isLiveReady(): Promise<boolean> {
  status ??= fetch("/api/buscar", { method: "POST", body: '{"kind":"estado"}' })
    .then((response) => response.json())
    .then((data) => data.ready === true)
    .catch(() => {
      status = undefined;
      return false;
    });
  return status;
}
