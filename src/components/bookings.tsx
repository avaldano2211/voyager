"use client";

import { useState } from "react";
import { newId, removeItem, saveItem } from "@/lib/store";
import { showToast } from "@/lib/toast";
import {
  BOOKING_KINDS,
  byDateAndTime,
  formatDate,
  type Booking,
  type BookingKind,
  type Trip,
} from "@/lib/trips";
import { Field, Form, Modal } from "./ui";

export function BookingRow({ booking, onEdit }: { booking: Booking; onEdit?: () => void }) {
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
        {onEdit && (
          <button className="button-quiet -mr-3" aria-label={`Editar ${booking.title}`} onClick={onEdit}>
            Editar
          </button>
        )}
      </div>
    </li>
  );
}

export function Bookings({ trip }: { trip: Trip }) {
  const [editing, setEditing] = useState<Booking | null>(null);
  const bookings = [...trip.bookings].sort(byDateAndTime);

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="title">Reservas</h2>
        <button
          className="button"
          onClick={() =>
            setEditing({ id: newId(), kind: "vuelo", title: "", code: "", date: trip.start, time: "", notes: "" })
          }
        >
          Añadir reserva
        </button>
      </div>
      {bookings.length === 0 ? (
        <p className="text-muted">
          Guarda aquí vuelos, hoteles y coches con su código, para tenerlos a mano
          sin conexión.
        </p>
      ) : (
        <ul className="panel divide-y divide-line">
          {bookings.map((b) => (
            <BookingRow key={b.id} booking={b} onEdit={() => setEditing(b)} />
          ))}
        </ul>
      )}

      {editing && (
        <Modal title={editing.title || "Nueva reserva"} onClose={() => setEditing(null)}>
          <Form
            submitLabel="Guardar reserva"
            onDone={() => setEditing(null)}
            onRemove={
              editing.title ? () => removeItem(trip.id, "bookings", editing, editing.title) : undefined
            }
            onSave={(value) => {
              if (!value("title")) return "Escribe el nombre de la reserva.";
              return saveItem(trip.id, "bookings", {
                id: editing.id,
                kind: value("kind") as BookingKind,
                title: value("title"),
                code: value("code"),
                date: value("date"),
                time: value("time"),
                notes: value("notes"),
              });
            }}
          >
            <Field label="Tipo">
              <select name="kind" className="field" defaultValue={editing.kind}>
                {Object.entries(BOOKING_KINDS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Código (opcional)">
              <input name="code" className="field" maxLength={60} autoComplete="off" defaultValue={editing.code} />
            </Field>
            <Field label="Nombre" wide>
              <input name="title" className="field" maxLength={120} defaultValue={editing.title} />
            </Field>
            <Field label="Fecha (opcional)">
              <input name="date" type="date" className="field" defaultValue={editing.date} />
            </Field>
            <Field label="Hora (opcional)">
              <input name="time" type="time" className="field" defaultValue={editing.time} />
            </Field>
            <Field label="Notas (opcional)" wide>
              <textarea name="notes" rows={3} className="field py-2" maxLength={2000} defaultValue={editing.notes} />
            </Field>
          </Form>
        </Modal>
      )}
    </section>
  );
}
