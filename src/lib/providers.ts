export type Link = { name: string; url: string };
export type FlightQuery = {
  from: string;
  to: string;
  depart: string;
  /** Empty for a one-way flight. */
  back: string;
  adults: number;
  currency: string;
};
export type StayQuery = { where: string; checkIn: string; checkOut: string; adults: number };

const query = (base: string, params: Record<string, string | number>) =>
  `${base}?${new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))}`;

// These pages don't publish how their addresses work, except Google Maps. If one
// stops filling in the search, its home page still opens.

export function flightLinks(q: FlightQuery): Link[] {
  const short = (date: string) => date.slice(2).replaceAll("-", "");
  const from = q.from.toLowerCase();
  const to = q.to.toLowerCase();
  return [
    {
      name: "Google Vuelos",
      url: query("https://www.google.com/travel/flights", {
        hl: "es",
        curr: q.currency,
        q: `Flights from ${q.from} to ${q.to} on ${q.depart}${q.back ? ` through ${q.back}` : " one way"}`,
      }),
    },
    {
      name: "Skyscanner",
      url: query(
        `https://www.skyscanner.com/transport/flights/${from}/${to}/${short(q.depart)}/${q.back ? `${short(q.back)}/` : ""}`,
        { adultsv2: q.adults },
      ),
    },
    {
      name: "Kayak",
      url: `https://www.kayak.com/flights/${q.from}-${q.to}/${q.depart}${q.back ? `/${q.back}` : ""}/${q.adults}adults`,
    },
  ];
}

export function stayLinks(q: StayQuery): Link[] {
  return [
    {
      name: "Booking",
      url: query("https://www.booking.com/searchresults.es.html", {
        ss: q.where, checkin: q.checkIn, checkout: q.checkOut,
        group_adults: q.adults, no_rooms: 1, group_children: 0,
      }),
    },
    {
      name: "Airbnb",
      url: query(`https://www.airbnb.com/s/${encodeURIComponent(q.where)}/homes`, {
        checkin: q.checkIn, checkout: q.checkOut, adults: q.adults,
      }),
    },
    {
      name: "Google Hoteles",
      url: query("https://www.google.com/travel/search", { hl: "es", q: `hoteles en ${q.where}` }),
    },
  ];
}

const maps = (text: string): Link => ({
  name: "Google Maps",
  url: query("https://www.google.com/maps/search/", { api: 1, query: text }),
});

export const foodLinks = (where: string): Link[] => [maps(`restaurantes en ${where}`)];
export const sightLinks = (where: string): Link[] => [
  maps(`qué ver en ${where}`),
  { name: "Viator", url: query("https://www.viator.com/searchResults/all", { text: where }) },
];

export const carLinks = (airport: string, city: string, from: string, to: string): Link[] => [
  { name: "Kayak", url: `https://www.kayak.com/cars/${airport}/${from}/${to}` },
  maps(`alquiler de coches en ${city}`),
];
