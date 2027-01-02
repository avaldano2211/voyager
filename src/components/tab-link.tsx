"use client";

import type { ReactNode } from "react";
import type { Trip } from "@/lib/trips";

export const tripUrl = (id: string, tab: string) =>
  tab === "resumen" ? `/viaje?id=${id}` : `/viaje?id=${id}&ver=${tab}`;

/** Changes the tab with no request to the server, so it also works offline. */
export function TabLink({
  trip,
  tab,
  current,
  className,
  children,
}: {
  trip: Trip;
  tab: string;
  current?: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <a
      href={tripUrl(trip.id, tab)}
      aria-current={current ? "page" : undefined}
      className={className}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey) return;
        event.preventDefault();
        window.history.replaceState(null, "", tripUrl(trip.id, tab));
      }}
    >
      {children}
    </a>
  );
}
