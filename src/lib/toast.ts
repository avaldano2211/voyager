"use client";

import { useSyncExternalStore } from "react";

export type Toast = { text: string; undo?: () => void };
let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(toast: Toast | null) {
  current = toast;
  listeners.forEach((listener) => listener());
}

export function showToast(text: string, undo?: () => void) {
  clearTimeout(timer);
  set({ text, undo });
  timer = setTimeout(hideToast, undo ? 8000 : 4000);
}

export function hideToast() {
  clearTimeout(timer);
  set(null);
}

export function useToast(): Toast | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => null,
  );
}
