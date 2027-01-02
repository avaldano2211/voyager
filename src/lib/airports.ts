export type Airport = { code: string; city: string; name: string; country: string };

/** City names in Spanish and how the airport list has them. */
const SPANISH: Record<string, string> = {
  londres: "london", "nueva york": "new york", "ciudad de mexico": "mexico city",
  cdmx: "mexico city", roma: "rome", milan: "milano|milan", venecia: "venice",
  florencia: "florence", napoles: "naples", turin: "torino|turin", ginebra: "geneva",
  bruselas: "brussels", colonia: "cologne", francfort: "frankfurt",
  estocolmo: "stockholm", copenhague: "copenhagen", varsovia: "warsaw", praga: "prague",
  viena: "vienna", atenas: "athens", estambul: "istanbul", moscu: "moscow",
  pekin: "beijing", tokio: "tokyo", seul: "seoul", "el cairo": "cairo",
  marrakech: "marrakesh", "nueva orleans": "new orleans", filadelfia: "philadelphia",
  "la habana": "havana", "ciudad de panama": "panama", "ciudad de guatemala": "guatemala",
  lisboa: "lisbon", oporto: "porto", sevilla: "seville", edimburgo: "edinburgh",
  sidney: "sydney", "ciudad del cabo": "cape town", singapur: "singapore",
  niza: "nice", marsella: "marseille", burdeos: "bordeaux",
};

/** Airports listed under a town that nobody looks for. */
const CITIES: Record<string, string> = { MXP: "Milan", LIN: "Milan", BGY: "Bergamo" };

export const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

type Row = [code: string, city: string, name: string, country: string, size: number];
type Entry = Airport & { text: string; cityText: string; order: number };

export function readAirports(rows: Row[]): Entry[] {
  const spanish = new Intl.DisplayNames("es", { type: "region" });
  const english = new Intl.DisplayNames("en", { type: "region" });
  return rows.map(([code, town, name, country], order) => {
    const city = CITIES[code] ?? (town.replace(/ \(.*\)/, "").replaceAll(" De ", " de ") || name);
    return {
      code,
      city,
      name,
      country: spanish.of(country) ?? country,
      cityText: plain(city),
      text: plain(`${city} ${name} ${spanish.of(country)} ${english.of(country)}`),
      // The list has the big airports first.
      order,
    };
  });
}

/** 0 is the best match; 9 is no match. */
function rank(airport: Entry, text: string, aliases: string[]): number {
  if (airport.code.toLowerCase() === text) return 0;
  if (airport.cityText === text) return 1;
  const names = [text, ...aliases].filter((name) => airport.cityText.startsWith(name));
  // "panama" is the start of "panama city", but "brasil" is not that of "brasilia".
  if (names.some((name) => !/[a-z]/.test(airport.cityText.charAt(name.length)))) return 2;
  if (names.length > 0) return 3;
  return text.split(/\s+/).every((word) => airport.text.includes(word)) ? 4 : 9;
}

function matches(airports: Entry[], query: string, worst: number): Airport[] {
  const text = plain(query);
  if (text.length < 2) return [];
  const aliases = Object.entries(SPANISH)
    .filter(([name]) => name.startsWith(text))
    .flatMap(([, names]) => names.split("|"));
  return airports
    .map((airport) => ({ airport, rank: rank(airport, text, aliases) }))
    .filter((match) => match.rank <= worst)
    .sort((a, b) => a.rank - b.rank || a.airport.order - b.airport.order)
    .map(({ airport: { code, city, name, country } }) => ({ code, city, name, country }));
}

/** Airports for a code, a city, an airport name or a country, the best first. */
export const searchAirports = (airports: Entry[], query: string) =>
  matches(airports, query, 4).slice(0, 7);

/** The airport of a destination such as "Lisboa, Portugal", if the city has one. */
export const airportOf = (airports: Entry[], destination: string): Airport | null =>
  matches(airports, destination.split(",")[0], 2)[0] ?? null;

let loading: Promise<Entry[]> | undefined;

/** Loaded the first time someone looks for a flight, and kept afterwards. */
export function loadAirports(): Promise<Entry[]> {
  loading ??= fetch("/airports.json")
    .then((response) => {
      if (!response.ok) throw new Error(`${response.status}`);
      return response.json();
    })
    .then(readAirports)
    .catch((error) => {
      loading = undefined;
      throw error;
    });
  return loading;
}
