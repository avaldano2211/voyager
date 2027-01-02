import { isDate, webAddress } from "./trips.ts";
import type { Place } from "./places.ts";

// Live prices and ratings, from Google through SerpApi. Shared by the server
// route, which holds the key, and the page, which only sees these types.

export type FlightOffer = {
  id: string;
  airlines: string;
  numbers: string;
  from: string;
  to: string;
  /** "YYYY-MM-DD HH:MM", in each airport's own time. */
  departs: string;
  arrives: string;
  minutes: number;
  stops: string[];
  /** In whole units of the currency, or null when it isn't known. */
  price: number | null;
};
export type LiveQuery =
  | { kind: "estado" }
  | {
      kind: "vuelos";
      from: string;
      to: string;
      depart: string;
      back: string;
      adults: number;
      currency: string;
    }
  | {
      kind: "hoteles";
      where: string;
      checkIn: string;
      checkOut: string;
      adults: number;
      currency: string;
    }
  | { kind: "restaurantes" | "visitas"; lat: number; lon: number };

export type LiveAnswer = { flights?: FlightOffer[]; places?: Place[]; page?: string };

type Raw = Record<string, unknown>;
const record = (value: unknown): Raw =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Raw) : {};
const records = (value: unknown): Raw[] => (Array.isArray(value) ? value.map(record) : []);
const text = (value: unknown): string => (typeof value === "string" ? value : "");
const number = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

/** Checks what the page sent. Returns null when it isn't a search we make. */
export function readQuery(value: unknown): LiveQuery | null {
  const raw = record(value);
  const adults = number(raw.adults);
  const currency = text(raw.currency);
  const common =
    adults !== null && Number.isInteger(adults) && adults >= 1 && adults <= 9 &&
    /^[A-Z]{3}$/.test(currency);
  switch (raw.kind) {
    case "estado":
      return { kind: "estado" };
    case "vuelos": {
      const [from, to, depart, back] = [raw.from, raw.to, raw.depart, raw.back].map(text);
      if (!common || ![from, to].every((code) => /^[A-Z]{3}$/.test(code)) || from === to) return null;
      if (!isDate(depart) || (back && (!isDate(back) || back < depart))) return null;
      return { kind: "vuelos", from, to, depart, back, adults, currency };
    }
    case "hoteles": {
      const [where, checkIn, checkOut] = [raw.where, raw.checkIn, raw.checkOut].map(text);
      if (!common || !where.trim() || where.length > 200) return null;
      if (!isDate(checkIn) || !isDate(checkOut) || checkOut <= checkIn) return null;
      return { kind: "hoteles", where, checkIn, checkOut, adults, currency };
    }
    case "restaurantes":
    case "visitas": {
      const lat = number(raw.lat);
      const lon = number(raw.lon);
      if (lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
      return { kind: raw.kind, lat, lon };
    }
    default:
      return null;
  }
}

export function serpParams(q: Exclude<LiveQuery, { kind: "estado" }>): Record<string, string> {
  switch (q.kind) {
    case "vuelos":
      return {
        engine: "google_flights", hl: "es", currency: q.currency, adults: String(q.adults),
        departure_id: q.from, arrival_id: q.to, outbound_date: q.depart,
        ...(q.back ? { type: "1", return_date: q.back } : { type: "2" }),
      };
    case "hoteles":
      return {
        engine: "google_hotels", hl: "es", currency: q.currency, adults: String(q.adults),
        q: q.where, check_in_date: q.checkIn, check_out_date: q.checkOut,
      };
    default:
      return {
        engine: "google_maps", type: "search", hl: "es",
        q: q.kind === "restaurantes" ? "restaurantes" : "lugares de interés turístico",
        ll: `@${q.lat.toFixed(5)},${q.lon.toFixed(5)},14z`,
      };
  }
}

export function readFlights(data: unknown): LiveAnswer {
  const raw = record(data);
  const flights = [...records(raw.best_flights), ...records(raw.other_flights)].flatMap(
    (offer, i): FlightOffer[] => {
      const legs = records(offer.flights);
      if (legs.length === 0) return [];
      const first = record(legs[0].departure_airport);
      const last = record(legs[legs.length - 1].arrival_airport);
      return [
        {
          id: String(i),
          airlines: [...new Set(legs.map((leg) => text(leg.airline)).filter(Boolean))].join(" y "),
          numbers: legs.map((leg) => text(leg.flight_number)).filter(Boolean).join(", "),
          from: text(first.id),
          to: text(last.id),
          departs: text(first.time),
          arrives: text(last.time),
          minutes: number(offer.total_duration) ?? 0,
          stops: records(offer.layovers).map((stop) => text(stop.id) || text(stop.name)),
          price: number(offer.price),
        },
      ];
    },
  );
  return { flights, page: webAddress(text(record(raw.search_metadata).google_flights_url)) };
}

const place = (id: string, name: string, spot: Raw): Place | null => {
  const lat = number(spot.latitude);
  const lon = number(spot.longitude);
  if (!name || lat === null || lon === null) return null;
  return {
    id, name, lat, lon,
    detail: "", address: "", phone: "", website: "", hours: "", description: "",
    photo: "", photoPage: "", rating: null, reviews: 0, price: "", wikidata: "", wikipedia: "",
  };
};

export function readHotels(data: unknown): LiveAnswer {
  const places = records(record(data).properties).flatMap((raw, i): Place[] => {
    const base = place(`h${i}`, text(raw.name), record(raw.gps_coordinates));
    if (!base) return [];
    const stars = number(raw.extracted_hotel_class);
    const night = text(record(raw.rate_per_night).lowest);
    const total = text(record(raw.total_rate).lowest);
    return [
      {
        ...base,
        detail: stars ? `Hotel de ${stars} ${stars === 1 ? "estrella" : "estrellas"}` : "Alojamiento",
        website: webAddress(text(raw.link)),
        description: text(raw.description),
        photo: webAddress(text(records(raw.images)[0]?.thumbnail)),
        rating: number(raw.overall_rating),
        reviews: number(raw.reviews) ?? 0,
        price: [night && `${night} por noche`, total && `${total} en total`].filter(Boolean).join(", "),
      },
    ];
  });
  return { places };
}

export function readMaps(data: unknown): LiveAnswer {
  const places = records(record(data).local_results).flatMap((raw, i): Place[] => {
    const base = place(text(raw.place_id) || `m${i}`, text(raw.title), record(raw.gps_coordinates));
    if (!base) return [];
    return [
      {
        ...base,
        detail: text(raw.type),
        address: text(raw.address),
        phone: text(raw.phone),
        website: webAddress(text(raw.website)),
        description: text(raw.description),
        photo: webAddress(text(raw.thumbnail)),
        rating: number(raw.rating),
        reviews: number(raw.reviews) ?? 0,
        price: text(raw.price),
      },
    ];
  });
  return { places };
}
