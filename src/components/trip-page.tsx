"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toCalendar } from "@/lib/calendar";
import { addTrips, deleteTrip, newId, SAVE_ERROR, updateTrip, useTrips } from "@/lib/store";
import { showToast } from "@/lib/toast";
import { countdown, formatRange, mapLink, today, type Trip } from "@/lib/trips";
import { Bookings } from "./bookings";
import { Money } from "./money";
import { Notes } from "./notes";
import { Overview } from "./overview";
import { Packing } from "./packing";
import { Plan } from "./plan";
import { PrintTrip } from "./print-trip";
import { Scene } from "./scene";
import { ShareDialog } from "./share-dialog";
import { TripForm } from "./trip-form";
import { download, fileName, Unreadable } from "./ui";

const TABS = {
  resumen: ["Resumen", Overview],
  plan: ["Plan", Plan],
  reservas: ["Reservas", Bookings],
  gastos: ["Gastos", Money],
  maleta: ["Maleta", Packing],
  notas: ["Notas", Notes],
} as const;
type Tab = keyof typeof TABS;

export function TripPage() {
  const params = useSearchParams();
  const { trips, status } = useTrips();
  if (status === "loading") return <p className="text-muted">Cargando…</p>;
  if (status === "unreadable") return <Unreadable />;

  const trip = trips.find((item) => item.id === params.get("id"));
  if (!trip)
    return (
      <div className="grid justify-items-start gap-4">
        <h1 className="title">Este viaje no está aquí</h1>
        <p className="text-muted">
          Puede que se haya borrado o que lo crearas en otro navegador.
        </p>
        <Link href="/" className="button">
          Ver mis viajes
        </Link>
      </div>
    );
  const tab = params.get("ver") ?? "";
  return <TripView trip={trip} tab={Object.hasOwn(TABS, tab) ? (tab as Tab) : "resumen"} />;
}

export function tripUrl(id: string, tab: string) {
  return tab === "resumen" ? `/viaje?id=${id}` : `/viaje?id=${id}&ver=${tab}`;
}

function TripView({ trip, tab }: { trip: Trip; tab: Tab }) {
  const [dialog, setDialog] = useState<"edit" | "share" | null>(null);
  const router = useRouter();
  const Panel = TABS[tab][1];

  function duplicate() {
    const id = newId();
    if (addTrips([{ ...trip, id, name: `${trip.name} (copia)` }])) {
      showToast("Copia creada");
      router.push(tripUrl(id, "resumen"));
    } else showToast(SAVE_ERROR);
  }

  return (
    <>
      <div className="grid gap-6 print:hidden">
        <section className="rounded-xl border border-line bg-surface">
          <div className="scene-rise h-44 overflow-hidden rounded-t-[11px] sm:h-72">
            <Scene name={trip.scene} />
          </div>
          <div className="grid gap-4 p-5 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
              <div className="min-w-0">
                <h1 className="font-display text-4xl leading-none font-bold text-balance break-words sm:text-6xl">
                  {trip.name}
                </h1>
                <p className="mt-2 text-lg text-muted break-words">
                  {trip.destination && (
                    <>
                      <a
                        className="text-accent underline"
                        href={mapLink(trip.destination)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {trip.destination}
                      </a>
                      ,{" "}
                    </>
                  )}
                  {formatRange(trip.start, trip.end)}
                </p>
              </div>
              <p className="font-display text-3xl font-bold text-accent">{countdown(trip, today())}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="button" onClick={() => setDialog("share")}>
                Compartir
              </button>
              <button className="button-outline" onClick={() => setDialog("edit")}>
                Editar
              </button>
              <details
                className="relative"
                onClick={(event) => {
                  if ((event.target as Element).closest("button")) event.currentTarget.open = false;
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
                }}
              >
                <summary className="button-outline list-none [&::-webkit-details-marker]:hidden">
                  Más
                </summary>
                <div className="absolute right-0 z-10 mt-1 grid w-60 justify-items-start rounded-lg border border-line bg-surface p-2 shadow-lg sm:right-auto sm:left-0">
                  <button
                    className="button-quiet"
                    onClick={() =>
                      download(`${fileName(trip.name)}.ics`, "text/calendar", toCalendar(trip))
                    }
                  >
                    Pasar al calendario
                  </button>
                  <button className="button-quiet" onClick={() => window.print()}>
                    Imprimir o guardar PDF
                  </button>
                  <button className="button-quiet" onClick={duplicate}>
                    Duplicar viaje
                  </button>
                  <button
                    className="button-quiet text-danger"
                    onClick={() => {
                      if (deleteTrip(trip)) router.push("/");
                      else showToast(SAVE_ERROR);
                    }}
                  >
                    Borrar viaje
                  </button>
                </div>
              </details>
            </div>
          </div>
        </section>

        <nav
          aria-label="Partes del viaje"
          className="sticky top-0 z-[5] -mx-4 flex overflow-x-auto border-b border-line bg-background px-4 [scrollbar-width:none] sm:mx-0 sm:px-0"
        >
          {Object.entries(TABS).map(([key, [label]]) => (
            <a
              key={key}
              href={tripUrl(trip.id, key)}
              aria-current={key === tab ? "page" : undefined}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey) return;
                event.preventDefault();
                // No request to the server, so it also works offline.
                window.history.replaceState(null, "", tripUrl(trip.id, key));
              }}
              className="flex min-h-12 shrink-0 items-center border-b-3 border-transparent px-3 font-semibold text-muted hover:text-foreground aria-[current]:border-accent aria-[current]:text-foreground sm:px-4"
            >
              {label}
            </a>
          ))}
        </nav>

        <Panel trip={trip} />
      </div>

      <PrintTrip trip={trip} />

      {dialog === "edit" && (
        <TripForm
          initial={trip}
          onClose={() => setDialog(null)}
          onSave={(details) => updateTrip(trip.id, (current) => ({ ...current, ...details }))}
        />
      )}
      {dialog === "share" && <ShareDialog trip={trip} onClose={() => setDialog(null)} />}
    </>
  );
}
