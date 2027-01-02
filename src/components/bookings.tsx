"use client";

import { useState } from "react";
import { newId } from "@/lib/store";
import { showToast } from "@/lib/toast";
import {
  BOOKING_KINDS,
  byDateAndTime,
  formatDate,
  mapLink,
  near,
  type Booking,
  type Trip,
} from "@/lib/trips";
import { BookingForm } from "./booking-form";
import { TabLink } from "./tab-link";

export function BookingRow({
  trip,
  booking,
  onEdit,
}: {
  trip: Trip;
  booking: Booking;
  onEdit?: () => void;
}) {
  return (
    <li className="flex flex-wrap items-start gap-x-6 gap-y-1 p-4">
      <div className="min-w-0 flex-1 basis-52">
        <p className="text-muted">{BOOKING_KINDS[booking.kind]}</p>
        <p className="subtitle break-words">{booking.title}</p>
        <p className="text-muted">
          {booking.date
            ? formatDate(booking.date, { weekday: "short", day: "numeric", month: "short" })
            : "Sin fecha"}
          {booking.time && `, ${booking.time}`}
        </p>
        {booking.place && (
          <a
            href={mapLink(near(booking, trip))}
            target="_blank"
            rel="noreferrer"
            className="text-accent underline break-words"
          >
            {booking.place}
          </a>
        )}
        {booking.notes && <p className="break-words whitespace-pre-line">{booking.notes}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-x-2">
        {booking.code && (
          <button
            className="min-h-11 cursor-pointer rounded-md border border-dashed border-muted px-3 font-display text-xl font-semibold break-all hover:border-accent"
            aria-label={`Copiar código ${booking.code}`}
            onClick={() =>
              navigator.clipboard.writeText(booking.code).then(
                () => showToast("Código copiado"),
                () => showToast("No se ha podido copiar."),
              )
            }
          >
            {booking.code}
          </button>
        )}
        {booking.link && (
          <a href={booking.link} target="_blank" rel="noreferrer" className="button-quiet">
            Abrir web
          </a>
        )}
        {onEdit && (
          <button className="button-quiet -mr-3" aria-label={`Editar ${booking.title}`} onClick={onEdit}>
            Editar
          </button>
        )}
      </div>
    </li>
  );
}

export const blankBooking = (fields: Partial<Booking>): Booking => ({
  id: newId(),
  kind: "otro",
  title: "",
  code: "",
  date: "",
  time: "",
  place: "",
  spot: null,
  link: "",
  notes: "",
  ...fields,
});

export function Bookings({ trip }: { trip: Trip }) {
  const [editing, setEditing] = useState<Booking | null>(null);
  const bookings = [...trip.bookings].sort(byDateAndTime);

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="title">Reservas</h2>
        <div className="flex flex-wrap gap-2">
          <TabLink trip={trip} tab="buscar" className="button">
            Buscar
          </TabLink>
          <button
            className="button-outline"
            onClick={() => setEditing(blankBooking({ kind: "vuelo", date: trip.start }))}
          >
            Añadir a mano
          </button>
        </div>
      </div>
      {bookings.length === 0 ? (
        <p className="text-muted">
          Busca vuelos, hoteles y restaurantes, y guarda aquí lo que reserves con su
          código, para tenerlo a mano sin conexión.
        </p>
      ) : (
        <ul className="panel divide-y divide-line">
          {bookings.map((b) => (
            <BookingRow key={b.id} trip={trip} booking={b} onEdit={() => setEditing(b)} />
          ))}
        </ul>
      )}

      {editing && (
        <BookingForm trip={trip} booking={editing} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}
