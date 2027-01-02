"use client";

import { useEffect, useState } from "react";
import { airportOf, loadAirports, type Airport } from "@/lib/airports";
import type { FlightOffer } from "@/lib/live";
import { searchLive, useCode } from "@/lib/live-client";
import { SearchError } from "@/lib/places";
import { carLinks, flightLinks } from "@/lib/providers";
import { formatDate, isDate, today, type Booking, type Trip } from "@/lib/trips";
import { AirportField } from "./airport-field";
import { BookingForm } from "./booking-form";
import { blankBooking } from "./bookings";
import { ProviderLinks } from "./provider-links";
import { ErrorText, Field } from "./ui";

/** The airport of the trip's destination, until another one is chosen. */
function useDestination(trip: Trip) {
  const [chosen, setChosen] = useState<Airport | null>();
  const [guess, setGuess] = useState<Airport | null>(null);
  useEffect(() => {
    let stale = false;
    loadAirports().then(
      (airports) => !stale && setGuess(airportOf(airports, trip.destination)),
      () => {},
    );
    return () => {
      stale = true;
    };
  }, [trip.destination]);
  return [chosen === undefined ? guess : chosen, setChosen] as const;
}

export function adultsOf(trip: Trip) {
  return Math.min(9, Math.max(1, trip.travelers.length));
}

export function AdultsField({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <Field label="Adultos">
      <select className="field" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
    </Field>
  );
}

const length = (minutes: number) => `${Math.floor(minutes / 60)} h ${minutes % 60} min`;

export function SearchFlights({ trip }: { trip: Trip }) {
  const [from, setFrom] = useState<Airport | null>(null);
  const [to, setTo] = useDestination(trip);
  const [depart, setDepart] = useState(trip.start);
  const [back, setBack] = useState(trip.end);
  const [adults, setAdults] = useState(adultsOf(trip));
  const [saving, setSaving] = useState<Booking | null>(null);

  const problem = !from
    ? "Elige el aeropuerto de salida."
    : !to
      ? "Elige el aeropuerto de llegada."
      : from.code === to.code
        ? "La salida y la llegada son el mismo aeropuerto."
        : !isDate(depart)
          ? "Elige la fecha de ida."
          : depart < today()
            ? "La fecha de ida ya ha pasado."
            : back && back < depart
              ? "La vuelta no puede ser antes de la ida."
              : "";
  const query =
    from && to && !problem
      ? { from: from.code, to: to.code, depart, back, adults, currency: trip.currency }
      : null;

  const flight = (a: Airport, b: Airport, date: string) =>
    setSaving(
      blankBooking({
        kind: "vuelo",
        title: `Vuelo ${a.city} a ${b.city}`,
        date,
        place: `${a.name} (${a.code})`.slice(0, 200),
      }),
    );

  return (
    <div className="grid gap-6">
      <div className="panel grid grid-cols-2 gap-4 p-4 sm:p-6 lg:grid-cols-4">
        <div className="col-span-2">
          <AirportField label="Desde" value={from} onChange={setFrom} />
        </div>
        <div className="col-span-2">
          <AirportField label="Hasta" value={to} onChange={setTo} />
        </div>
        <Field label="Ida">
          <input type="date" className="field" value={depart} onChange={(e) => setDepart(e.target.value)} />
        </Field>
        <Field label="Vuelta (opcional)">
          <input type="date" className="field" value={back} onChange={(e) => setBack(e.target.value)} />
        </Field>
        <AdultsField value={adults} onChange={setAdults} />
      </div>
      {!query || !from || !to ? (
        <p role="status" className="text-muted">
          {problem}
        </p>
      ) : (
        <>
          <LiveFlights
            key={JSON.stringify(query)}
            query={query}
            onSave={(offer) =>
              setSaving(
                blankBooking({
                  kind: "vuelo",
                  title: `Vuelo ${from.city} a ${to.city}`,
                  date: offer.departs.slice(0, 10),
                  // "9:05" is how some times come.
                  time: offer.departs.slice(11).padStart(5, "0"),
                  place: `${from.name} (${from.code})`.slice(0, 200),
                  notes: [offer.airlines, offer.numbers].filter(Boolean).join(", "),
                }),
              )
            }
          />
          <ProviderLinks title="Comparar precios en" links={flightLinks(query)} />
          <div className="grid justify-items-start gap-2">
            <h3 className="subtitle">¿Ya lo has reservado?</h3>
            <div className="flex flex-wrap gap-2">
              <button className="button" onClick={() => flight(from, to, depart)}>
                Apuntar la ida
              </button>
              {back && (
                <button className="button" onClick={() => flight(to, from, back)}>
                  Apuntar la vuelta
                </button>
              )}
            </div>
          </div>
        </>
      )}
      {saving && <BookingForm trip={trip} booking={saving} onClose={() => setSaving(null)} />}
    </div>
  );
}

function LiveFlights({
  query,
  onSave,
}: {
  query: Parameters<typeof flightLinks>[0];
  onSave: (offer: FlightOffer) => void;
}) {
  const code = useCode();
  const [state, setState] = useState<"idle" | "loading">("idle");
  const [error, setError] = useState("");
  const [offers, setOffers] = useState<FlightOffer[] | null>(null);
  const [page, setPage] = useState("");
  if (!code && !error) return null;

  async function search() {
    setState("loading");
    setError("");
    try {
      const answer = await searchLive({ kind: "vuelos", ...query }, code);
      setOffers(answer.flights ?? []);
      setPage(answer.page ?? "");
    } catch (e) {
      setError(e instanceof SearchError ? e.message : "No se han podido ver los precios.");
    }
    setState("idle");
  }
  const money = new Intl.NumberFormat("es", {
    style: "currency",
    currency: query.currency,
    maximumFractionDigits: 0,
  });

  return (
    <div className="grid justify-items-start gap-4">
      {code && !offers && (
        <button className="button" disabled={state === "loading"} onClick={search}>
          {state === "loading" ? "Buscando vuelos…" : "Ver precios aquí"}
        </button>
      )}
      <ErrorText>{error}</ErrorText>
      {offers?.length === 0 && <p role="status">No hay vuelos para esas fechas.</p>}
      {offers && offers.length > 0 && (
        <>
          <ul className="panel w-full divide-y divide-line">
            {offers.map((offer) => (
              <li key={offer.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="subtitle tabular-nums">
                    {offer.departs.slice(11)} a {offer.arrives.slice(11)}
                    {offer.arrives.slice(0, 10) !== offer.departs.slice(0, 10) &&
                      ` del ${formatDate(offer.arrives.slice(0, 10), { day: "numeric", month: "short" })}`}
                  </p>
                  <p className="text-muted">
                    {offer.airlines}. {length(offer.minutes)},{" "}
                    {offer.stops.length === 0 ? "directo" : `escala en ${offer.stops.join(" y ")}`}
                  </p>
                </div>
                <p className="font-display text-3xl font-bold tabular-nums">
                  {offer.price === null ? "Sin precio" : money.format(offer.price)}
                </p>
                <button className="button-quiet" onClick={() => onSave(offer)}>
                  Apuntar
                </button>
              </li>
            ))}
          </ul>
          <p className="text-muted">
            {query.back ? "Precio de ida y vuelta; los horarios son los de la ida. " : ""}
            Precios de Google Vuelos. Se reserva en la web de la aerolínea o la agencia.{" "}
            {page && (
              <a href={page} target="_blank" rel="noreferrer" className="text-accent underline">
                Reservar desde Google Vuelos
              </a>
            )}
          </p>
        </>
      )}
    </div>
  );
}

export function SearchCars({ trip }: { trip: Trip }) {
  const [airport, setAirport] = useDestination(trip);
  const [from, setFrom] = useState(trip.start);
  const [to, setTo] = useState(trip.end);
  const [saving, setSaving] = useState<Booking | null>(null);
  const problem = !airport
    ? "Elige el aeropuerto donde recoger el coche."
    : !isDate(from) || !isDate(to)
      ? "Elige las fechas."
      : from < today()
        ? "La fecha de recogida ya ha pasado."
        : to < from
          ? "La devolución no puede ser antes de la recogida."
          : "";
  return (
    <div className="grid gap-6">
      <div className="panel grid grid-cols-2 gap-4 p-4 sm:p-6 lg:grid-cols-4">
        <div className="col-span-2">
          <AirportField label="Recoger en" value={airport} onChange={setAirport} />
        </div>
        <Field label="Recogida">
          <input type="date" className="field" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="Devolución">
          <input type="date" className="field" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
      </div>
      {problem || !airport ? (
        <p role="status" className="text-muted">
          {problem}
        </p>
      ) : (
        <>
          <ProviderLinks title="Comparar precios en" links={carLinks(airport.code, airport.city, from, to)} />
          <button
            className="button justify-self-start"
            onClick={() =>
              setSaving(
                blankBooking({
                  kind: "coche",
                  title: `Coche en ${airport.city}`,
                  date: from,
                  place: `${airport.name} (${airport.code})`.slice(0, 200),
                }),
              )
            }
          >
            Apuntar mi reserva
          </button>
        </>
      )}
      {saving && <BookingForm trip={trip} booking={saving} onClose={() => setSaving(null)} />}
    </div>
  );
}
