"use client";

import { useCallback, useEffect, useState } from "react";
import { plain } from "@/lib/airports";
import type { LiveAnswer } from "@/lib/live";
import { searchLive, useCode } from "@/lib/live-client";
import {
  describe,
  distance,
  findAreas,
  findPlaces,
  SearchError,
  type Area,
  type Place,
  type PlaceKind,
} from "@/lib/places";
import { foodLinks, sightLinks, stayLinks } from "@/lib/providers";
import { newId } from "@/lib/store";
import { isDate, mapLink, today, type Activity, type Booking, type Trip } from "@/lib/trips";
import { ActivityForm } from "./activity-form";
import { BookingForm } from "./booking-form";
import { blankBooking } from "./bookings";
import { PlaceMap } from "./place-map";
import { ProviderLinks } from "./provider-links";
import { AdultsField, adultsOf } from "./search-flights";
import { ErrorText, Field } from "./ui";

/** Where to look: what was typed, and the places on the map that match it. */
export type SearchSpot = { text: string; areas: Area[]; area: Area | null };

const PAGE = 20;
const WORDS: Record<PlaceKind, { loading: string; none: string }> = {
  hoteles: { loading: "Buscando hoteles…", none: "No hay hoteles en el mapa por esta zona." },
  restaurantes: {
    loading: "Buscando restaurantes…",
    none: "No hay restaurantes en el mapa por esta zona.",
  },
  visitas: { loading: "Buscando qué ver…", none: "No hay lugares de interés en el mapa por esta zona." },
};

type Result = { places: Place[]; live: boolean; warning: string };

const message = (error: unknown) =>
  error instanceof SearchError ? error.message : "No se ha podido buscar. Prueba de nuevo.";

export function SearchPlaces({
  trip,
  kind,
  spot,
  onSpot,
}: {
  trip: Trip;
  kind: PlaceKind;
  spot: SearchSpot;
  onSpot: (spot: SearchSpot) => void;
}) {
  const code = useCode();
  const [text, setText] = useState(spot.text);
  const [checkIn, setCheckIn] = useState(trip.start);
  const [checkOut, setCheckOut] = useState(trip.end);
  const [adults, setAdults] = useState(adultsOf(trip));
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [filter, setFilter] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [selected, setSelected] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [activity, setActivity] = useState<Activity | null>(null);

  const { area } = spot;
  const stay = kind === "hoteles";
  const datesProblem = !stay
    ? ""
    : !isDate(checkIn) || !isDate(checkOut)
      ? "Elige las fechas de entrada y salida."
      : checkOut <= checkIn
        ? "La salida tiene que ser después de la entrada."
        : checkIn < today()
          ? "La fecha de entrada ya ha pasado."
          : "";

  const load = useCallback(
    async (at: Area): Promise<Result> => {
      let warning = "";
      if (code && !datesProblem) {
        try {
          const answer: LiveAnswer = await searchLive(
            kind === "hoteles"
              ? { kind, where: at.name.slice(0, 200), checkIn, checkOut, adults, currency: trip.currency }
              : { kind, lat: at.lat, lon: at.lon },
            code,
          );
          if (answer.places && answer.places.length > 0)
            return { places: answer.places, live: true, warning };
        } catch (e) {
          // The free search still works, so show it with the reason.
          warning = message(e);
        }
      }
      return { places: await findPlaces(kind, at), live: false, warning };
    },
    [code, kind, datesProblem, checkIn, checkOut, adults, trip.currency],
  );

  // Coming from another kind of place with an area already chosen, or choosing one.
  // Dates are left out: changing them only matters after pressing the button.
  const [asked, setAsked] = useState(0);
  const key = area && `${area.lat},${area.lon},${asked}`;
  useEffect(() => {
    if (!area) return;
    let stale = false;
    load(area).then(
      async (found) => {
        if (stale) return;
        setResult(found);
        if (kind !== "visitas" || found.live) return;
        const places = await describe(found.places.slice(0, 50));
        if (!stale) setResult({ ...found, places: [...places, ...found.places.slice(50)] });
      },
      (e) => {
        if (!stale) setError(message(e));
      },
    );
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  function go(next: SearchSpot) {
    setError("");
    setResult(null);
    setFilter("");
    setShown(PAGE);
    setSelected("");
    setAsked((n) => n + 1);
    onSpot(next);
  }

  async function search() {
    const query = text.trim();
    if (!query) return setError("Escribe una ciudad o un barrio.");
    if (datesProblem) return setError(datesProblem);
    setLocating(true);
    setError("");
    try {
      const areas = await findAreas(query);
      go({ text: query, areas, area: areas[0] });
    } catch (e) {
      setResult(null);
      onSpot({ text: query, areas: [], area: null });
      setError(message(e));
    }
    setLocating(false);
  }

  const words = plain(filter);
  const matching = (result?.places ?? []).filter(
    (p) => !words || plain(`${p.name} ${p.detail} ${p.description}`).includes(words),
  );
  const visible = matching.slice(0, shown);
  const loading = locating || (area !== null && !result && !error);
  const city = area?.city ?? "";

  const placeText = (p: Place) =>
    [p.name, p.address, city && !p.address.includes(city) ? city : ""].filter(Boolean).join(", ").slice(0, 200);
  const saved = (p: Place) =>
    [...trip.activities, ...trip.bookings].some(
      (item) => item.spot?.lat === p.lat && item.spot.lon === p.lon,
    );

  const select = useCallback((id: string) => {
    setSelected(id);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById(`place-${id}`)
      ?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  }, []);

  const addBooking = (p: Place) =>
    setBooking(
      blankBooking({
        kind: stay ? "hotel" : kind === "restaurantes" ? "restaurante" : "actividad",
        title: p.name.slice(0, 120),
        date: stay && isDate(checkIn) ? checkIn : trip.start,
        place: placeText(p),
        spot: { lat: p.lat, lon: p.lon },
        link: p.website,
        notes: [stay && !datesProblem && `Salida el ${checkOut.split("-").reverse().join("/")}`, p.phone && `Tel. ${p.phone}`]
          .filter(Boolean)
          .join("\n"),
      }),
    );
  const addActivity = (p: Place) =>
    setActivity({
      id: newId(),
      date: trip.start,
      time: "",
      title: p.name.slice(0, 120),
      place: placeText(p),
      spot: { lat: p.lat, lon: p.lon },
      notes: p.hours ? `Horario: ${p.hours}` : "",
    });

  const links = !area
    ? []
    : stay
      ? datesProblem
        ? []
        : stayLinks({ where: city, checkIn, checkOut, adults })
      : kind === "restaurantes"
        ? foodLinks(city)
        : sightLinks(city);

  return (
    <div className="grid gap-6">
      <form
        noValidate
        className="panel grid grid-cols-2 items-end gap-4 p-4 sm:p-6 lg:grid-cols-4"
        onSubmit={(event) => {
          event.preventDefault();
          search();
        }}
      >
        <div className={stay ? "col-span-2 lg:col-span-4" : "col-span-2 lg:col-span-3"}>
          <Field label="Ciudad o barrio">
            <input
              className="field"
              maxLength={120}
              placeholder="Por ejemplo, Copacabana, Río de Janeiro"
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </Field>
        </div>
        {stay && (
          <>
            <Field label="Entrada">
              <input type="date" className="field" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
            </Field>
            <Field label="Salida">
              <input type="date" className="field" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
            </Field>
            <AdultsField value={adults} onChange={setAdults} />
          </>
        )}
        <button className={`button ${stay ? "" : "col-span-2 lg:col-span-1"}`} disabled={loading}>
          Buscar
        </button>
      </form>

      <div role="status" className="empty:hidden">
        {loading && <p className="text-muted">{WORDS[kind].loading}</p>}
        {result && result.places.length === 0 && <p>{WORDS[kind].none}</p>}
      </div>
      <ErrorText>{error || (result?.warning ?? "")}</ErrorText>

      {area && spot.areas.length > 1 && (
        <Field label="Zona">
          <select
            className="field"
            value={spot.areas.indexOf(area)}
            onChange={(event) => go({ ...spot, area: spot.areas[Number(event.target.value)] })}
          >
            {!spot.areas.includes(area) && <option value={-1}>Zona elegida en el mapa</option>}
            {spot.areas.map((option, i) => (
              <option key={option.name} value={i}>
                {option.name}
              </option>
            ))}
          </select>
        </Field>
      )}

      {links.length > 0 && (
        <ProviderLinks
          title={stay ? `Precios y reservas en ${city}` : `Más opciones en ${city}`}
          links={links}
        />
      )}

      {area && result && result.places.length > 0 && (
        <div className="grid gap-4">
          <PlaceMap
            label="Mapa de resultados"
            selected={selected}
            onSelect={select}
            points={visible.map((p, i) => ({ id: p.id, name: p.name, label: String(i + 1), lat: p.lat, lon: p.lon }))}
            onSearchHere={
              result.live && stay ? undefined : (center) => go({ ...spot, area: { ...area, ...center } })
            }
          />
          <div className="flex flex-wrap items-end justify-between gap-4">
            <p role="status" className="text-muted">
              {matching.length === 1 ? "1 resultado" : `${matching.length} resultados`}
              {!result.live &&
                (kind === "visitas" ? ", primero los más conocidos" : ", primero los más cercanos al centro")}
            </p>
            <div className="w-full sm:w-72">
              <Field label="Filtrar por nombre o tipo">
                <input
                  type="search"
                  className="field"
                  value={filter}
                  onChange={(event) => {
                    setFilter(event.target.value);
                    setShown(PAGE);
                  }}
                />
              </Field>
            </div>
          </div>
          <ol className="grid gap-4 lg:grid-cols-2">
            {visible.map((p, i) => (
              <li
                key={p.id}
                id={`place-${p.id}`}
                className={`panel flex min-w-0 flex-col ${p.id === selected ? "border-accent outline-2 outline-accent" : ""}`}
              >
                {p.photo && (
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element -- photos come from other sites */}
                    <img
                      src={p.photo}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-44 w-full rounded-t-[7px] object-cover"
                    />
                    {p.photoPage && (
                      <a
                        href={p.photoPage}
                        target="_blank"
                        rel="noreferrer"
                        className="absolute right-2 bottom-2 rounded bg-black/70 px-2 py-1 text-sm text-white underline"
                      >
                        Autor de la foto
                      </a>
                    )}
                  </div>
                )}
                <div className="grid flex-1 content-between gap-3 p-4">
                  <div className="min-w-0">
                    <h3 className="subtitle break-words">
                      {i + 1}. {p.name}
                    </h3>
                    <p className="text-muted">
                      {[p.detail, `a ${formatDistance(distance(area, p))} ${spot.areas.includes(area) ? "del centro" : "de ese punto"}`]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                    {p.rating !== null && (
                      <p className="font-semibold">
                        {p.rating.toLocaleString("es")} de 5, {p.reviews.toLocaleString("es")} opiniones
                      </p>
                    )}
                    {p.price && <p className="text-lg font-semibold">{p.price}</p>}
                    {p.description && <p className="break-words first-letter:uppercase">{p.description}</p>}
                    {p.address && <p className="break-words">{p.address}</p>}
                    {saved(p) && <p className="font-semibold text-accent">Ya está en tu viaje</p>}
                  </div>
                  <div className="-mx-3 flex flex-wrap">
                    {kind === "hoteles" ? (
                      <button className="button-quiet" aria-label={`Apuntar reserva en ${p.name}`} onClick={() => addBooking(p)}>
                        Apuntar reserva
                      </button>
                    ) : (
                      <>
                        <button className="button-quiet" aria-label={`Añadir ${p.name} al plan`} onClick={() => addActivity(p)}>
                          Añadir al plan
                        </button>
                        <button className="button-quiet" aria-label={`Apuntar reserva en ${p.name}`} onClick={() => addBooking(p)}>
                          Apuntar reserva
                        </button>
                      </>
                    )}
                    {stay && !datesProblem && (
                      <a
                        className="button-quiet"
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Ver precio de ${p.name} en Booking`}
                        href={stayLinks({ where: `${p.name}, ${city}`, checkIn, checkOut, adults })[0].url}
                      >
                        Ver precio en Booking
                      </a>
                    )}
                    {p.website && (
                      <a className="button-quiet" target="_blank" rel="noreferrer" aria-label={`Web de ${p.name}`} href={p.website}>
                        Web
                      </a>
                    )}
                    <a
                      className="button-quiet"
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Ver ${p.name} en Google Maps`}
                      href={mapLink(placeText(p))}
                    >
                      {stay ? "Mapa" : "Opiniones en Google Maps"}
                    </a>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          {matching.length > shown && (
            <button className="button-outline justify-self-center" onClick={() => setShown(shown + PAGE)}>
              Ver más
            </button>
          )}
          <p className="text-muted">
            {result.live ? (
              "Precios y opiniones de Google, buscados ahora. Se reserva en la web de cada sitio."
            ) : (
              <>
                Lugares de{" "}
                <a className="text-accent underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
                  OpenStreetMap
                </a>
                , un mapa hecho por voluntarios: puede faltar algún sitio o haber cerrado. No incluye
                precios ni opiniones.
              </>
            )}
          </p>
        </div>
      )}

      {booking && <BookingForm trip={trip} booking={booking} onClose={() => setBooking(null)} />}
      {activity && <ActivityForm trip={trip} activity={activity} onClose={() => setActivity(null)} />}
    </div>
  );
}

const formatDistance = (km: number) =>
  km < 1 ? `${Math.max(10, Math.round(km * 100) * 10)} m` : `${km.toLocaleString("es", { maximumFractionDigits: 1 })} km`;
