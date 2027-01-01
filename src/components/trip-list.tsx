"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addTrip, newId, useTrips } from "@/lib/store";
import { formatDate, formatMoney, totalSpent, tripDays } from "@/lib/trips";
import { Unreadable } from "./messages";
import { TripForm } from "./trip-form";

export function TripList() {
  const { trips, status } = useTrips();
  const [creating, setCreating] = useState(false);
  const router = useRouter();

  if (status === "loading") return <p className="text-muted">Cargando…</p>;
  if (status === "unreadable") return <Unreadable />;

  const sorted = [...trips].sort((a, b) => a.start.localeCompare(b.start));

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Mis viajes</h1>
        {!creating && (
          <button className="button" onClick={() => setCreating(true)}>
            Nuevo viaje
          </button>
        )}
      </div>

      {creating && (
        <TripForm
          submitLabel="Crear viaje"
          onCancel={() => setCreating(false)}
          onSubmit={(details) => {
            const id = newId();
            const saved = addTrip({ ...details, id, activities: [], expenses: [] });
            if (saved) router.push(`/viaje/${id}`);
            return saved;
          }}
        />
      )}

      {sorted.length === 0 && !creating && (
        <p className="text-muted">
          Aún no tienes viajes. Crea el primero con sus fechas y luego añade el
          plan y los gastos.
        </p>
      )}

      {sorted.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {sorted.map((trip) => {
            const days = tripDays(trip.start, trip.end).length;
            return (
              <li key={trip.id}>
                <Link
                  href={`/viaje/${trip.id}`}
                  className="grid gap-1 p-4 hover:bg-background sm:grid-cols-[1fr_auto] sm:items-center sm:gap-6 sm:px-6"
                >
                  <span className="min-w-0">
                    <span className="block text-lg font-medium break-words">{trip.name}</span>
                    {trip.destination && (
                      <span className="block text-muted break-words">{trip.destination}</span>
                    )}
                  </span>
                  <span className="text-muted tabular-nums sm:text-right">
                    <span className="block">
                      {formatDate(trip.start)} a {formatDate(trip.end)} ({days}{" "}
                      {days === 1 ? "día" : "días"})
                    </span>
                    <span className="block">
                      {formatMoney(totalSpent(trip), trip.currency)}
                      {trip.budget > 0 && ` de ${formatMoney(trip.budget, trip.currency)}`}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-sm text-muted">
        Tus viajes se guardan solo en este navegador. Si borras sus datos, se
        pierden.
      </p>
    </div>
  );
}
