import { addDays, BOOKING_KINDS, type Trip } from "./trips.ts";

const escape = (text: string) =>
  text.replace(/[\\;,]/g, "\\$&").replace(/\r\n|\r|\n/g, "\\n");

/** Lines may have 75 bytes at most; longer ones go on after a space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  let out = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      out += "\r\n ";
      size = 1;
    }
    out += char;
    size += bytes;
  }
  return out;
}

const compact = (date: string) => date.replaceAll("-", "");

function times(date: string, time: string): string[] {
  if (!time)
    return [
      `DTSTART;VALUE=DATE:${compact(date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(date, 1))}`,
    ];
  // No time zone on purpose: 10:30 means 10:30 at the destination.
  return [`DTSTART:${compact(date)}T${time.replace(":", "")}00`, "DURATION:PT1H"];
}

/** The trip as an iCalendar file, for Google Calendar, Apple or Outlook. */
export function toCalendar(trip: Trip, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  const event = (id: string, when: string[], fields: Record<string, string>) => [
    "BEGIN:VEVENT",
    `UID:${id}@voyager`,
    `DTSTAMP:${stamp}`,
    ...when,
    ...Object.entries(fields)
      .filter(([, value]) => value)
      .map(([key, value]) => `${key}:${escape(value)}`),
    "END:VEVENT",
  ];
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Voyager//ES",
      ...event(
        trip.id,
        [
          `DTSTART;VALUE=DATE:${compact(trip.start)}`,
          `DTEND;VALUE=DATE:${compact(addDays(trip.end, 1))}`,
        ],
        { SUMMARY: trip.name, LOCATION: trip.destination },
      ),
      ...trip.activities.flatMap((a) =>
        event(`${trip.id}-${a.id}`, times(a.date, a.time), {
          SUMMARY: a.title,
          LOCATION: a.place,
          DESCRIPTION: a.notes,
        }),
      ),
      ...trip.bookings
        .filter((b) => b.date)
        .flatMap((b) =>
          event(`${trip.id}-${b.id}`, times(b.date, b.time), {
            SUMMARY: `${BOOKING_KINDS[b.kind]}: ${b.title}`,
            LOCATION: b.place,
            DESCRIPTION: [b.code && `Código: ${b.code}`, b.notes]
              .filter(Boolean)
              .join("\n"),
          }),
        ),
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}
