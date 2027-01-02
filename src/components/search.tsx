"use client";

import { useEffect, useState } from "react";
import { isLiveReady, saveCode, useCode } from "@/lib/live-client";
import { PLACE_KINDS, type PlaceKind } from "@/lib/places";
import type { Trip } from "@/lib/trips";
import { SearchCars, SearchFlights } from "./search-flights";
import { SearchPlaces, type SearchSpot } from "./search-places";

const KINDS = {
  vuelos: "Vuelos",
  hoteles: "Hoteles",
  restaurantes: "Restaurantes",
  visitas: "Qué ver",
  coches: "Coches",
};
type Kind = keyof typeof KINDS;
const isPlaceKind = (kind: Kind): kind is PlaceKind =>
  (PLACE_KINDS as readonly string[]).includes(kind);

/** Only shown when the site has live prices set up. */
function LivePrices() {
  const [ready, setReady] = useState(false);
  const code = useCode();
  useEffect(() => {
    isLiveReady().then(setReady);
  }, []);
  if (!ready) return null;
  return code ? (
    <p className="flex flex-wrap items-center gap-x-2 text-muted">
      Precios en vivo activados.
      <button className="button-quiet" onClick={() => saveCode("")}>
        Desactivar
      </button>
    </p>
  ) : (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        saveCode(String(new FormData(event.currentTarget).get("code")).trim());
      }}
    >
      <label className="grid gap-1">
        <span className="font-medium">Clave para ver precios en vivo</span>
        <input name="code" type="password" autoComplete="off" required className="field" />
      </label>
      <button className="button-outline">Activar</button>
    </form>
  );
}

export function Search({ trip }: { trip: Trip }) {
  const [kind, setKind] = useState<Kind>("vuelos");
  // Kept here so that it stays when going from hotels to restaurants.
  const [spot, setSpot] = useState<SearchSpot>({ text: trip.destination, areas: [], area: null });
  return (
    <section className="grid gap-6">
      <div className="grid gap-4">
        <h2 className="title">Buscar</h2>
        <div role="group" aria-label="Qué buscas" className="flex flex-wrap gap-2">
          {Object.entries(KINDS).map(([key, label]) => (
            <button
              key={key}
              aria-pressed={key === kind}
              className={key === kind ? "button" : "button-outline"}
              onClick={() => setKind(key as Kind)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {/* Hidden rather than removed, so that what was typed is still there. */}
      <div hidden={kind !== "vuelos"}>
        <SearchFlights trip={trip} />
      </div>
      {isPlaceKind(kind) && (
        <SearchPlaces key={kind} trip={trip} kind={kind} spot={spot} onSpot={setSpot} />
      )}
      <div hidden={kind !== "coches"}>
        <SearchCars trip={trip} />
      </div>
      <LivePrices />
    </section>
  );
}
