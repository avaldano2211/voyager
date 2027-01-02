"use client";

import { removeItem, saveItem } from "@/lib/store";
import {
  BOOKING_KINDS,
  webAddress,
  type Booking,
  type BookingKind,
  type Trip,
} from "@/lib/trips";
import { Field, Form, Modal } from "./ui";

export function BookingForm({
  trip,
  booking,
  onClose,
  onSaved,
}: {
  trip: Trip;
  booking: Booking;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const exists = trip.bookings.some((b) => b.id === booking.id);
  return (
    <Modal title={exists ? booking.title : "Nueva reserva"} onClose={onClose}>
      <Form
        submitLabel="Guardar reserva"
        onDone={onClose}
        onRemove={exists ? () => removeItem(trip.id, "bookings", booking, booking.title) : undefined}
        onSave={(value) => {
          if (!value("title")) return "Escribe el nombre de la reserva.";
          const link = webAddress(value("link"));
          if (value("link") && !link) return "Revisa la dirección web.";
          const saved = saveItem(trip.id, "bookings", {
            id: booking.id,
            kind: value("kind") as BookingKind,
            title: value("title"),
            code: value("code"),
            date: value("date"),
            time: value("time"),
            place: value("place"),
            // Another place was typed, so the point on the map is no longer right.
            spot: value("place") === booking.place ? booking.spot : null,
            link,
            notes: value("notes"),
          });
          if (saved) onSaved?.();
          return saved;
        }}
      >
        <Field label="Tipo">
          <select name="kind" className="field" defaultValue={booking.kind}>
            {Object.entries(BOOKING_KINDS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Código (opcional)">
          <input name="code" className="field" maxLength={60} autoComplete="off" defaultValue={booking.code} />
        </Field>
        <Field label="Nombre" wide>
          <input name="title" className="field" maxLength={120} defaultValue={booking.title} />
        </Field>
        <Field label="Fecha (opcional)">
          <input name="date" type="date" className="field" defaultValue={booking.date} />
        </Field>
        <Field label="Hora (opcional)">
          <input name="time" type="time" className="field" defaultValue={booking.time} />
        </Field>
        <Field label="Lugar (opcional)" wide>
          <input name="place" className="field" maxLength={200} defaultValue={booking.place} />
        </Field>
        <Field label="Página web (opcional)" wide>
          <input name="link" inputMode="url" autoComplete="off" className="field" maxLength={2000} defaultValue={booking.link} />
        </Field>
        <Field label="Notas (opcional)" wide>
          <textarea name="notes" rows={3} className="field py-2" maxLength={2000} defaultValue={booking.notes} />
        </Field>
      </Form>
    </Modal>
  );
}
