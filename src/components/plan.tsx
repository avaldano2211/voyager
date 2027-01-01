"use client";

import { useState } from "react";
import { newId, removeItem, saveItem } from "@/lib/store";
import {
  activitiesOn,
  activitiesOutside,
  formatDate,
  isDate,
  mapLink,
  near,
  routeLink,
  today,
  tripDays,
  type Activity,
  type Trip,
} from "@/lib/trips";
import { Field, Form, Modal } from "./ui";

export const dayName = (date: string) =>
  formatDate(date, { weekday: "long", day: "numeric", month: "long" });

export function Plan({ trip }: { trip: Trip }) {
  const [editing, setEditing] = useState<Activity | null>(null);
  const days = tripDays(trip.start, trip.end);
  const outside = activitiesOutside(trip);
  const now = today();
  const blank = (date: string): Activity => ({
    id: newId(),
    date,
    time: "",
    title: "",
    place: "",
    notes: "",
  });

  const row = (activity: Activity, label: string) => (
    <li key={activity.id} className="flex items-start gap-4 py-2">
      <span className="w-16 shrink-0 pt-2 font-semibold tabular-nums">{label}</span>
      <div className="min-w-0 flex-1 pt-2">
        <p className="break-words">{activity.title}</p>
        {activity.place && (
          <a
            href={mapLink(near(activity.place, trip))}
            target="_blank"
            rel="noreferrer"
            className="text-accent underline break-words"
          >
            {activity.place}
          </a>
        )}
        {activity.notes && (
          <p className="text-muted break-words whitespace-pre-line">{activity.notes}</p>
        )}
      </div>
      <button
        className="button-quiet -mr-3"
        aria-label={`Editar ${activity.title}`}
        onClick={() => setEditing(activity)}
      >
        Editar
      </button>
    </li>
  );

  return (
    <section className="grid gap-6">
      {outside.length > 0 && (
        <div className="rounded-lg border border-danger p-4">
          <h2 className="subtitle">Fuera de las fechas del viaje</h2>
          <ul>
            {outside.map((a) => row(a, formatDate(a.date, { day: "numeric", month: "short" })))}
          </ul>
        </div>
      )}

      <ol className="grid gap-4">
        {days.map((day, i) => {
          const activities = activitiesOn(trip, day);
          const route = routeLink(activities, trip);
          return (
            <li
              key={day}
              className={`panel grid gap-x-6 p-4 sm:grid-cols-[9rem_1fr] sm:p-6 ${day === now ? "border-accent" : ""}`}
            >
              <div>
                <h2 className="font-display text-3xl leading-none font-bold">Día {i + 1}</h2>
                <p className="mt-1 text-muted first-letter:uppercase">{dayName(day)}</p>
                {day === now && <p className="font-semibold text-accent">Hoy</p>}
              </div>
              <div className="min-w-0">
                {activities.length > 0 && (
                  <ul className="divide-y divide-line">
                    {activities.map((a) => row(a, a.time || "Sin hora"))}
                  </ul>
                )}
                <div className="-ml-3 flex flex-wrap">
                  <button
                    className="button-quiet"
                    aria-label={`Añadir actividad al día ${i + 1}`}
                    onClick={() => setEditing(blank(day))}
                  >
                    Añadir actividad
                  </button>
                  {route && (
                    <a href={route} target="_blank" rel="noreferrer" className="button-quiet">
                      Ver ruta en Google Maps
                    </a>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {editing && (
        <Modal title={editing.title || "Nueva actividad"} onClose={() => setEditing(null)}>
          <Form
            submitLabel="Guardar actividad"
            onDone={() => setEditing(null)}
            onRemove={
              editing.title
                ? () => removeItem(trip.id, "activities", editing, editing.title)
                : undefined
            }
            onSave={(value) => {
              if (!value("title")) return "Escribe qué vais a hacer.";
              if (!isDate(value("date"))) return "Elige el día.";
              return saveItem(trip.id, "activities", {
                id: editing.id,
                title: value("title"),
                date: value("date"),
                time: value("time"),
                place: value("place"),
                notes: value("notes"),
              });
            }}
          >
            <Field label="Qué" wide>
              <input name="title" className="field" maxLength={120} defaultValue={editing.title} />
            </Field>
            <Field label="Día">
              <select name="date" className="field" defaultValue={editing.date}>
                {(days.includes(editing.date) ? days : [editing.date, ...days]).map((day) => (
                  <option key={day} value={day}>
                    {formatDate(day, { weekday: "short", day: "numeric", month: "short" })}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Hora (opcional)">
              <input name="time" type="time" className="field" defaultValue={editing.time} />
            </Field>
            <Field label="Lugar (opcional, para verlo en el mapa)" wide>
              <input name="place" className="field" maxLength={120} defaultValue={editing.place} />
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
