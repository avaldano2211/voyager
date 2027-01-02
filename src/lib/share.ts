import { readTrip, type Trip } from "./trips.ts";

// The whole trip travels inside the link, after the "#". Browsers never send
// that part to the server, so nothing is uploaded anywhere.
const MAX_BYTES = 2_000_000;

async function pipe(
  bytes: Uint8Array<ArrayBuffer>,
  transform: GenericTransformStream,
): Promise<Uint8Array<ArrayBuffer>> {
  const reader = new Blob([bytes]).stream().pipeThrough(transform).getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    // A tiny link can unpack to something huge: stop before it fills the memory.
    if (size > MAX_BYTES) {
      await reader.cancel();
      throw new Error("Too large");
    }
    chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

/** Links go too: the one of a confirmed booking can open it without a password. */
export function withoutCodes(trip: Trip): Trip {
  return { ...trip, bookings: trip.bookings.map((b) => ({ ...b, code: "", link: "" })) };
}

export async function encodeTrip(trip: Trip): Promise<string> {
  const packed = await pipe(
    new TextEncoder().encode(JSON.stringify(trip)),
    new CompressionStream("deflate-raw"),
  );
  let binary = "";
  for (const byte of packed) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

/** Returns null when the link is incomplete or damaged. */
export async function decodeTrip(code: string): Promise<Trip | null> {
  try {
    const binary = atob(code.replaceAll("-", "+").replaceAll("_", "/"));
    const packed = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const bytes = await pipe(packed, new DecompressionStream("deflate-raw"));
    return readTrip(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}
