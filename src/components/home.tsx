"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { exampleTrip } from "@/lib/example";
import { addTrips, newId, SAVE_ERROR, useTrips } from "@/lib/store";
import { showToast } from "@/lib/toast";
import {
  countdown,
  formatMoney,
  formatRange,
  parseTrips,
  phase,
  today,
  totalSpent,
  type Trip,
} from "@/lib/trips";
import { Scene } from "./scene";
import { TripForm } from "./trip-form";
import { download, Unreadable } from "./ui";

export function Home() {
  const { trips, status } = useTrips();
  const [creating, setCreating] = useState(false);
  const router = useRouter();

  if (status === "loading") return <p className="text-muted">Cargando…</p>;
  if (status === "unreadable") return <Unreadable />;

  const now = today();
  const ahead = trips
    .filter((trip) => phase(trip, now) !== "past")
    .sort((a, b) => a.start.localeCompare(b.start));
  const past = trips
    .filter((trip) => phase(trip, now) === "past")
    .sort((a, b) => b.start.localeCompare(a.start));
  const [next, ...later] = ahead;

  function add(trip: Trip) {
    const saved = addTrips([trip]);
    if (saved) router.push(`/viaje?id=${trip.id}`);
    return saved;
  }
  const openExample = () => {
    if (!add(exampleTrip(newId(), now))) showToast(SAVE_ERROR);
  };

  return (
    <div className="grid gap-12">
      {trips.length === 0 ? (
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="scene-rise h-64 sm:h-96">
            <Scene name="playa" />
          </div>
          <div className="grid gap-5 p-6 sm:p-10">
            <h1 className="font-display text-5xl leading-none font-bold text-balance sm:text-7xl">
              Tu próximo viaje empieza aquí
            </h1>
            <p className="max-w-2xl text-lg text-muted">
              Reúne en un sitio el plan de cada día, las reservas, los gastos del
              grupo y la maleta. Sin registrarte, y también sin conexión.
            </p>
            <div className="flex flex-wrap gap-3">
              <button className="button" onClick={() => setCreating(true)}>
                Crear mi primer viaje
              </button>
              <button className="button-outline" onClick={openExample}>
                Ver un viaje de ejemplo
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-5xl leading-none font-bold">Mis viajes</h1>
            <button className="button" onClick={() => setCreating(true)}>
              Nuevo viaje
            </button>
          </div>
          {next && <NextTrip trip={next} now={now} />}
          {later.length > 0 && <Posters title="Más adelante" trips={later} now={now} />}
          {past.length > 0 && <Posters title="Recuerdos" trips={past} now={now} />}
        </>
      )}
      <Backup trips={trips} />
      {creating && (
        <TripForm
          onClose={() => setCreating(false)}
          onSave={(details) =>
            add({
              ...details,
              id: newId(),
              notes: "",
              activities: [],
              bookings: [],
              expenses: [],
              packing: [],
              travelers: [],
            })
          }
        />
      )}
    </div>
  );
}

function NextTrip({ trip, now }: { trip: Trip; now: string }) {
  const packed = trip.packing.filter((item) => item.done).length;
  const facts = [
    `${trip.activities.length} ${trip.activities.length === 1 ? "actividad" : "actividades"}`,
    trip.budget > 0
      ? `${formatMoney(totalSpent(trip), trip.currency)} de ${formatMoney(trip.budget, trip.currency)}`
      : formatMoney(totalSpent(trip), trip.currency),
    trip.packing.length > 0 && `Maleta: ${packed} de ${trip.packing.length}`,
  ].filter(Boolean);
  return (
    <Link
      href={`/viaje?id=${trip.id}`}
      className="group block overflow-hidden rounded-xl border border-line bg-surface hover:border-accent"
    >
      <div className="scene-rise h-56 sm:h-80">
        <Scene name={trip.scene} />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 p-5 sm:p-8">
        <div className="min-w-0">
          <h2 className="font-display text-4xl leading-none font-bold break-words group-hover:underline sm:text-6xl">
            {trip.name}
          </h2>
          <p className="mt-2 text-lg text-muted break-words">
            {trip.destination && `${trip.destination}, `}
            {formatRange(trip.start, trip.end)}
          </p>
          <p className="mt-3 flex flex-wrap gap-x-6 tabular-nums">
            {facts.map((fact) => (
              <span key={String(fact)}>{fact}</span>
            ))}
          </p>
        </div>
        <p className="font-display text-3xl font-bold text-accent sm:text-4xl">{countdown(trip, now)}</p>
      </div>
    </Link>
  );
}

function Posters({ title, trips, now }: { title: string; trips: Trip[]; now: string }) {
  return (
    <section className="grid gap-4">
      <h2 className="title">{title}</h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {trips.map((trip) => (
          <li key={trip.id}>
            <Link
              href={`/viaje?id=${trip.id}`}
              className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface hover:border-accent"
            >
              <div className="aspect-[4/5]">
                <Scene name={trip.scene} />
              </div>
              <div className="p-3">
                <h3 className="subtitle leading-none break-words group-hover:underline">{trip.name}</h3>
                <p className="mt-1 text-sm text-muted">{formatRange(trip.start, trip.end)}</p>
                {phase(trip, now) !== "past" && (
                  <p className="text-sm font-semibold text-accent">{countdown(trip, now)}</p>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Backup({ trips }: { trips: Trip[] }) {
  const input = useRef<HTMLInputElement>(null);

  async function restore(file: File) {
    const found = parseTrips(await file.text().catch(() => ""));
    if (!found) return showToast("Ese archivo no es una copia de Voyager.");
    // Never replace a trip that is already here: it may be newer.
    const known = new Set(trips.map((trip) => trip.id));
    const added = found.filter((trip) => !known.has(trip.id) && known.add(trip.id));
    if (added.length > 0 && !addTrips(added)) return showToast(SAVE_ERROR);
    const same = found.length - added.length;
    showToast(
      `Viajes recuperados: ${added.length}.` +
        (same > 0 ? ` Ya estaban y no se han cambiado: ${same}.` : ""),
    );
  }

  return (
    <section className="grid gap-2 border-t border-line pt-6 text-muted">
      <p className="max-w-2xl">
        Tus viajes se guardan solo en este navegador. Descarga una copia de vez en
        cuando, o para pasarlos a otro dispositivo.
      </p>
      <div className="-ml-3 flex flex-wrap">
        {trips.length > 0 && (
          <button
            className="button-quiet"
            onClick={() =>
              download(`voyager-copia-${today()}.json`, "application/json", JSON.stringify(trips, null, 2))
            }
          >
            Descargar copia
          </button>
        )}
        <button className="button-quiet" onClick={() => input.current?.click()}>
          Recuperar copia
        </button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          aria-label="Archivo de copia"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void restore(file);
          }}
        />
      </div>
    </section>
  );
}
