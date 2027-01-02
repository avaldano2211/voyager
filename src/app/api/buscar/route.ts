import { createHash, timingSafeEqual } from "node:crypto";
import { readFlights, readHotels, readMaps, readQuery, serpParams } from "@/lib/live";

// Live search with SerpApi. It stays off until both of these are set in Vercel:
//   SERPAPI_KEY     the key of the SerpApi account
//   VOYAGER_CLAVE   a code of 12 characters or more that people type in the app.
//                   The app is public, so without it anyone could spend the searches.
export const maxDuration = 60;

const fail = (status: number, message: string) => Response.json({ message }, { status });
const hash = (value: string) => createHash("sha256").update(value).digest();

export async function POST(request: Request) {
  const key = process.env.SERPAPI_KEY ?? "";
  const code = process.env.VOYAGER_CLAVE ?? "";
  const ready = key !== "" && code.length >= 12;

  const query = readQuery(await request.json().catch(() => null));
  if (!query) return fail(400, "Revisa los datos de la búsqueda.");
  if (query.kind === "estado") return Response.json({ ready });
  if (!ready) return fail(503, "Los precios en vivo no están activados.");
  if (!timingSafeEqual(hash(request.headers.get("x-voyager-clave") ?? ""), hash(encodeURIComponent(code))))
    return fail(401, "La clave de acceso no es correcta.");

  const url = `https://serpapi.com/search.json?${new URLSearchParams({ ...serpParams(query), api_key: key })}`;
  let status: number;
  let data: unknown;
  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(50_000) });
    status = response.status;
    data = await response.json();
  } catch {
    // Never log the error as it is: it may carry the address, with the key in it.
    console.error("SerpApi: no answer");
    return fail(502, "El servicio de precios no responde. Prueba de nuevo en un momento.");
  }
  const error = String((data as { error?: unknown } | null)?.error ?? "");
  // This is how it says that there are no results.
  const empty = /hasn't returned any results/i.test(error);
  if ((status !== 200 || error) && !empty) {
    console.error(`SerpApi: ${status} ${error.replaceAll(key, "***")}`);
    if (status === 429)
      return fail(429, "Se han gastado las búsquedas con precio de este mes o de esta hora.");
    return fail(502, "El servicio de precios ha dado un error. Prueba de nuevo más tarde.");
  }
  const read = { vuelos: readFlights, hoteles: readHotels, restaurantes: readMaps, visitas: readMaps };
  return Response.json(read[query.kind](data));
}
