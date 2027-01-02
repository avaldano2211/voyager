import { REGIONS } from "./regions.ts";
import { webAddress } from "./trips.ts";

// Free search on OpenStreetMap data, called straight from the browser. These are
// shared community servers: search only when the person asks, never while typing.
// https://operations.osmfoundation.org/policies/nominatim/
// https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances

export const PLACE_KINDS = ["hoteles", "restaurantes", "visitas"] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

/** `city` is the short name, for links and for the address of what is saved. */
export type Area = { name: string; city: string; lat: number; lon: number; country: string };
export type Place = {
  id: string;
  name: string;
  /** What it is: kind of food, museum, hotel stars... */
  detail: string;
  lat: number;
  lon: number;
  address: string;
  phone: string;
  website: string;
  hours: string;
  description: string;
  photo: string;
  /** Page with the author and licence of the photo. */
  photoPage: string;
  rating: number | null;
  reviews: number;
  price: string;
  wikidata: string;
  wikipedia: string;
};

/** An error whose message can be shown to the person. */
export class SearchError extends Error {}

const TIMEOUT = 20_000;

async function getJson(url: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT) });
  if (!response.ok) throw new Error(`${response.status}`);
  return response.json();
}

type Found = {
  display_name: string;
  lat: string;
  lon: string;
  boundingbox: [string, string, string, string];
  address?: { country_code?: string };
};

/** Turns results into areas, or null when the best one is as large as a country. */
export function readAreas(found: Found[]): Area[] | null {
  const isSmall = ({ boundingbox: [south, north, west, east] }: Found) =>
    Number(north) - Number(south) < 2 && Number(east) - Number(west) < 2;
  if (found.length > 0 && !isSmall(found[0])) return null;
  const areas = found.filter(isSmall).map((item) => ({
    name: item.display_name,
    city: item.display_name.split(",")[0],
    lat: Number(item.lat),
    lon: Number(item.lon),
    country: item.address?.country_code ?? "",
  }));
  return areas.filter((area, i) => areas.findIndex((other) => other.name === area.name) === i);
}

const areaCache = new Map<string, Area[]>();

export async function findAreas(query: string): Promise<Area[]> {
  const key = query.trim().toLowerCase();
  const cached = areaCache.get(key);
  if (cached) return cached;
  const params = new URLSearchParams({
    format: "jsonv2",
    limit: "5",
    addressdetails: "1",
    "accept-language": "es",
    q: query,
  });
  let found: Found[];
  try {
    found = (await getJson(`https://nominatim.openstreetmap.org/search?${params}`)) as Found[];
  } catch {
    throw new SearchError("El buscador de lugares no responde. Prueba de nuevo en un momento.");
  }
  const areas = readAreas(found);
  if (areas === null)
    throw new SearchError(`«${query}» es una zona muy grande. Escribe una ciudad o un barrio.`);
  if (areas.length === 0)
    throw new SearchError(`No encontramos «${query}». Revisa cómo está escrito o añade el país.`);
  areaCache.set(key, areas);
  return areas;
}

const SEARCHES: Record<PlaceKind, { radius: number; filters: string[] }> = {
  hoteles: {
    radius: 5000,
    filters: ['[tourism~"^(hotel|hostel|guest_house|motel|apartment)$"]'],
  },
  restaurantes: {
    radius: 1500,
    filters: ['[amenity~"^(restaurant|cafe|bar|fast_food)$"]'],
  },
  visitas: {
    radius: 8000,
    filters: [
      '[tourism~"^(attraction|museum|gallery|viewpoint|zoo|theme_park|aquarium)$"]',
      '[historic~"^(monument|castle|fort|ruins|archaeological_site)$"]',
    ],
  },
};

const LABELS: Record<string, string> = {
  hotel: "Hotel",
  hostel: "Hostal",
  guest_house: "Casa de huéspedes",
  motel: "Motel",
  apartment: "Apartamento",
  restaurant: "Restaurante",
  cafe: "Café",
  bar: "Bar",
  fast_food: "Comida rápida",
  attraction: "Lugar de interés",
  museum: "Museo",
  gallery: "Galería",
  viewpoint: "Mirador",
  zoo: "Zoo",
  theme_park: "Parque temático",
  aquarium: "Acuario",
  monument: "Monumento",
  castle: "Castillo",
  fort: "Fuerte",
  ruins: "Ruinas",
  archaeological_site: "Yacimiento arqueológico",
};
const CUISINES: Record<string, string> = {
  american: "americana", argentinian: "argentina", asian: "asiática",
  barbecue: "parrilla", brazilian: "brasileña", breakfast: "desayunos",
  burger: "hamburguesas", cake: "tartas", chicken: "pollo", chinese: "china",
  coffee_shop: "café", fish: "pescado", french: "francesa", german: "alemana",
  greek: "griega", ice_cream: "helados", indian: "india", international: "internacional",
  italian: "italiana", japanese: "japonesa", kebab: "kebab", korean: "coreana",
  lebanese: "libanesa", local: "local", mediterranean: "mediterránea",
  mexican: "mexicana", peruvian: "peruana", pizza: "pizza", portuguese: "portuguesa",
  regional: "regional", sandwich: "bocadillos", seafood: "marisco", spanish: "española",
  steak_house: "carnes", sushi: "sushi", tapas: "tapas", thai: "tailandesa",
  turkish: "turca", vegan: "vegana", vegetarian: "vegetariana", vietnamese: "vietnamita",
};

type Element = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags: Record<string, string>;
};

/** Kilometres in a straight line. */
export function distance(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function readElements(elements: Element[], kind: PlaceKind, from: { lat: number; lon: number }): Place[] {
  const places = elements.flatMap((element): Place[] => {
    const { tags } = element;
    const lat = element.lat ?? element.center?.lat;
    const lon = element.lon ?? element.center?.lon;
    if (lat === undefined || lon === undefined || !tags?.name) return [];
    const type =
      [tags.amenity, tags.tourism, tags.historic].map((t) => LABELS[t]).find(Boolean) ?? "";
    const cuisine = (tags.cuisine ?? "")
      .split(";")
      .map((c) => CUISINES[c.trim()])
      .filter(Boolean)
      .join(", ");
    const stars = /^[1-5]$/.test(tags.stars ?? "")
      ? `${tags.stars} ${tags.stars === "1" ? "estrella" : "estrellas"}`
      : "";
    return [
      {
        id: `${element.type}${element.id}`,
        name: tags["name:es"] ?? tags.name,
        detail: [type, kind === "hoteles" ? stars : cuisine].filter(Boolean).join(", "),
        lat,
        lon,
        address: [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" "),
        phone: tags.phone ?? tags["contact:phone"] ?? "",
        website: webAddress(tags.website ?? tags["contact:website"] ?? ""),
        hours: tags.opening_hours ?? "",
        description: "",
        photo: "",
        photoPage: "",
        rating: null,
        reviews: 0,
        price: "",
        wikidata: /^Q\d+$/.test(tags.wikidata ?? "") ? tags.wikidata : "",
        wikipedia: tags.wikipedia ?? "",
      },
    ];
  });
  // The same place is often drawn twice, as a point and as a building.
  const unique = places.filter(
    (p, i) =>
      places.findIndex((q) => q.name === p.name && distance(p, q) < 0.15) === i,
  );
  // Sights with an encyclopedia article first: they are the best known ones.
  const known = (p: Place) => (kind === "visitas" && (p.wikipedia || p.wikidata) ? 0 : 1);
  return unique.sort((a, b) => known(a) - known(b) || distance(from, a) - distance(from, b));
}

export function regionOf(country: string): string | undefined {
  return Object.keys(REGIONS).find((region) => REGIONS[region].split(" ").includes(country));
}

function servers(country: string): string[] {
  const region = regionOf(country);
  const regional =
    region && `https://ovp.dresel.systems/api${region === "eu" ? "" : `-${region}`}/interpreter`;
  return [...(regional ? [regional] : []), "https://overpass.private.coffee/api/interpreter"];
}

const placeCache = new Map<string, Place[]>();

export async function findPlaces(kind: PlaceKind, area: Area): Promise<Place[]> {
  const { radius, filters } = SEARCHES[kind];
  const at = `${area.lat.toFixed(5)},${area.lon.toFixed(5)}`;
  const cached = placeCache.get(kind + at);
  if (cached) return cached;
  const query = `[out:json][timeout:20];(${filters
    .map((filter) => `nwr${filter}[name](around:${radius},${at});`)
    .join("")});out center tags;`;
  let answered = false;
  for (const server of servers(area.country)) {
    try {
      const { elements } = (await getJson(server, {
        method: "POST",
        body: new URLSearchParams({ data: query }),
      })) as { elements: Element[] };
      answered = true;
      const places = readElements(elements, kind, area);
      // A region's server may not cover a border area, so an empty answer is
      // checked with the next one.
      if (places.length === 0) continue;
      placeCache.set(kind + at, places);
      return places;
    } catch {
      // Try the next server.
    }
  }
  if (answered) return [];
  throw new SearchError("El mapa no responde ahora mismo. Prueba de nuevo en un momento.");
}

/** Adds photos and a short description from Wikipedia. Missing ones stay empty. */
export async function describe(places: Place[]): Promise<Place[]> {
  const byLanguage = new Map<string, Place[]>();
  for (const place of places) {
    const language = /^([a-z]{2,3}):./.exec(place.wikipedia)?.[1];
    if (language) byLanguage.set(language, [...(byLanguage.get(language) ?? []), place]);
  }
  const photos = new Map<string, { photo: string; photoPage: string }>();
  const descriptions = new Map<string, string>();
  const title = (place: Place) => place.wikipedia.slice(place.wikipedia.indexOf(":") + 1);

  const jobs = [...byLanguage].map(async ([language, group]) => {
    const params = new URLSearchParams({
      action: "query", format: "json", formatversion: "2", origin: "*", redirects: "1",
      prop: "pageimages", piprop: "thumbnail|name", pithumbsize: "320", pilimit: "50",
      titles: group.slice(0, 50).map(title).join("|"),
    });
    const { query } = (await getJson(`https://${language}.wikipedia.org/w/api.php?${params}`)) as {
      query?: {
        pages?: { title: string; pageimage?: string; thumbnail?: { source: string } }[];
        normalized?: { from: string; to: string }[];
        redirects?: { from: string; to: string }[];
      };
    };
    const follow = (name: string) => {
      const normal = query?.normalized?.find((n) => n.from === name)?.to ?? name;
      return query?.redirects?.find((r) => r.from === normal)?.to ?? normal;
    };
    for (const place of group) {
      const page = query?.pages?.find((p) => p.title === follow(title(place)));
      if (page?.thumbnail && page.pageimage)
        photos.set(place.id, {
          photo: page.thumbnail.source,
          photoPage: `https://${language}.wikipedia.org/wiki/File:${encodeURIComponent(page.pageimage)}`,
        });
    }
  });

  const ids = places.map((p) => p.wikidata).filter(Boolean).slice(0, 50);
  if (ids.length > 0)
    jobs.push(
      (async () => {
        const params = new URLSearchParams({
          action: "wbgetentities", format: "json", origin: "*", props: "descriptions",
          languages: "es", ids: [...new Set(ids)].join("|"),
        });
        const { entities } = (await getJson(`https://www.wikidata.org/w/api.php?${params}`)) as {
          entities?: Record<string, { descriptions?: { es?: { value: string } } }>;
        };
        for (const [id, entity] of Object.entries(entities ?? {}))
          if (entity.descriptions?.es) descriptions.set(id, entity.descriptions.es.value);
      })(),
    );

  // Only extras: the list is useful without them.
  await Promise.allSettled(jobs);
  return places.map((place) => ({
    ...place,
    ...photos.get(place.id),
    description: descriptions.get(place.wikidata) ?? place.description,
  }));
}
