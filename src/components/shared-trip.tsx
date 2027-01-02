"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { decodeTrip } from "@/lib/share";
import { addTrips, newId, SAVE_ERROR } from "@/lib/store";
import { showToast } from "@/lib/toast";
import { formatRange, type Trip } from "@/lib/trips";
import { Scene } from "./scene";
import { TripDocument } from "./print-trip";

export function SharedTrip() {
  // undefined while reading, null when the link is no good.
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const router = useRouter();

  useEffect(() => {
    let current = true;
    const read = () =>
      void decodeTrip(location.hash.slice(1)).then((found) => {
        if (current) setTrip(found);
      });
    read();
    window.addEventListener("hashchange", read);
    return () => {
      current = false;
      window.removeEventListener("hashchange", read);
    };
  }, []);

  if (trip === undefined) return <p className="text-muted">Cargando…</p>;
  if (trip === null)
    return (
      <div className="grid justify-items-start gap-4">
        <h1 className="title">No se puede abrir este viaje</h1>
        <p className="text-muted">
          El enlace está incompleto. Pide que te lo envíen de nuevo y ábrelo entero.
        </p>
        <Link href="/" className="button">
          Ver mis viajes
        </Link>
      </div>
    );

  return (
    <div className="grid gap-8">
      <section className="overflow-hidden rounded-xl border border-line bg-surface print:hidden">
        <div className="scene-rise h-44 sm:h-72">
          <Scene name={trip.scene} />
        </div>
        <div className="grid gap-4 p-5 sm:p-8">
          <div>
            <p className="text-muted">Te han compartido un viaje</p>
            <h1 className="font-display text-4xl leading-none font-bold break-words sm:text-6xl">{trip.name}</h1>
            <p className="mt-2 text-lg text-muted break-words">
              {trip.destination && `${trip.destination}, `}
              {formatRange(trip.start, trip.end)}
            </p>
          </div>
          <button
            className="button justify-self-start"
            onClick={() => {
              const id = newId();
              if (addTrips([{ ...trip, id }])) router.push(`/viaje?id=${id}`);
              else showToast(SAVE_ERROR);
            }}
          >
            Guardar en mis viajes
          </button>
        </div>
      </section>
      <TripDocument trip={trip} />
    </div>
  );
}
