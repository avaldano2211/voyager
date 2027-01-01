"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteTrip, updateTrip, useTrips } from "@/lib/store";
import { formatDate } from "@/lib/trips";
import { Budget } from "./budget";
import { ErrorText, SAVE_ERROR, Unreadable } from "./messages";
import { Plan } from "./plan";
import { TripForm } from "./trip-form";

export function TripView({ id }: { id: string }) {
  const { trips, status } = useTrips();
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [error, setError] = useState("");
  const router = useRouter();

  if (status === "loading") return <p className="text-muted">Cargando…</p>;
  if (status === "unreadable") return <Unreadable />;

  const trip = trips.find((item) => item.id === id);
  if (!trip)
    return (
      <div className="grid justify-items-start gap-3">
        <h1 className="text-2xl font-semibold">Este viaje no está aquí</h1>
        <p className="text-muted">
          Puede que se haya borrado o que lo crearas en otro navegador.
        </p>
        <Link href="/" className="button">
          Ver mis viajes
        </Link>
      </div>
    );

  return (
    <div className="grid gap-8">
      {mode === "edit" ? (
        <TripForm
          initial={trip}
          submitLabel="Guardar cambios"
          onCancel={() => setMode("view")}
          onSubmit={(details) => {
            const saved = updateTrip(id, (current) => ({ ...current, ...details }));
            if (saved) setMode("view");
            return saved;
          }}
        />
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold break-words">{trip.name}</h1>
            <p className="mt-1 text-muted break-words">
              {trip.destination && `${trip.destination}, `}
              {formatDate(trip.start)} a {formatDate(trip.end)}
            </p>
          </div>
          {mode === "view" ? (
            <div className="-ml-3 flex sm:ml-0">
              <button className="button-quiet" onClick={() => setMode("edit")}>
                Editar viaje
              </button>
              <button className="button-quiet" onClick={() => setMode("delete")}>
                Borrar viaje
              </button>
            </div>
          ) : (
            <div className="grid gap-2">
              <p>¿Borrar el viaje con su plan y sus gastos? No se puede deshacer.</p>
              <div className="flex gap-2">
                <button
                  className="button bg-danger"
                  onClick={() => {
                    if (deleteTrip(id)) router.push("/");
                    else setError(SAVE_ERROR);
                  }}
                >
                  Sí, borrar
                </button>
                <button className="button-quiet" autoFocus onClick={() => setMode("view")}>
                  Cancelar
                </button>
              </div>
              <ErrorText>{error}</ErrorText>
            </div>
          )}
        </div>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
        <Plan trip={trip} />
        <Budget trip={trip} />
      </div>
    </div>
  );
}
