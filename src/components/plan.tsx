"use client";

import { useState } from "react";
import { newId, updateTrip } from "@/lib/store";
import {
  activitiesOn,
  activitiesOutside,
  formatDate,
  tripDays,
  type Activity,
  type Trip,
} from "@/lib/trips";
import { ErrorText, SAVE_ERROR } from "./messages";

const dayName = (date: string) =>
  formatDate(date, { weekday: "long", day: "numeric", month: "long" });

export function Plan({ trip }: { trip: Trip }) {
  const [error, setError] = useState("");
  const days = tripDays(trip.start, trip.end);
  const outside = activitiesOutside(trip);

  function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title")).trim();
    if (!title) return setError("Escribe qué vais a hacer.");
    const activity: Activity = {
      id: newId(),
      date: String(data.get("date")),
      time: String(data.get("time")),
      title,
    };
    const saved = updateTrip(trip.id, (current) => ({
      ...current,
      activities: [...current.activities, activity],
    }));
    setError(saved ? "" : SAVE_ERROR);
    if (!saved) return;
    // Keep the chosen day: people usually add several things to the same one.
    const field = form.elements.namedItem("title") as HTMLInputElement;
    field.value = "";
    (form.elements.namedItem("time") as HTMLInputElement).value = "";
    field.focus();
  }

  function remove(id: string) {
    const saved = updateTrip(trip.id, (current) => ({
      ...current,
      activities: current.activities.filter((a) => a.id !== id),
    }));
    setError(saved ? "" : SAVE_ERROR);
  }

  const row = (activity: Activity, label: string) => (
    <li key={activity.id} className="flex items-center gap-3">
      <span className="w-16 shrink-0 text-muted tabular-nums">{label}</span>
      <span className="min-w-0 flex-1 break-words">{activity.title}</span>
      <button
        className="button-quiet text-sm"
        aria-label={`Quitar ${activity.title}`}
        onClick={() => remove(activity.id)}
      >
        Quitar
      </button>
    </li>
  );

  return (
    <section className="grid min-w-0 gap-4">
      <h2 className="text-xl font-semibold">Plan</h2>
      <form onSubmit={add} noValidate className="grid grid-cols-[1fr_8rem] gap-3">
        <label className="grid min-w-0 gap-1 text-sm">
          Día
          <select name="date" className="field">
            {days.map((day) => (
              <option key={day} value={day}>
                {dayName(day)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid min-w-0 gap-1 text-sm">
          Hora (opcional)
          <input name="time" type="time" className="field" />
        </label>
        <label className="col-span-2 grid gap-1 text-sm">
          Actividad
          <input name="title" className="field" maxLength={120} />
        </label>
        <div className="col-span-2 grid justify-items-start gap-2">
          <ErrorText>{error}</ErrorText>
          <button className="button">Añadir al plan</button>
        </div>
      </form>

      {outside.length > 0 && (
        <div className="rounded-lg border border-danger p-4">
          <h3 className="font-medium">Fuera de las fechas del viaje</h3>
          <ul>
            {outside.map((a) =>
              row(a, formatDate(a.date, { day: "numeric", month: "short" })),
            )}
          </ul>
        </div>
      )}

      <ol className="divide-y divide-line rounded-lg border border-line bg-surface">
        {days.map((day) => {
          const activities = activitiesOn(trip, day);
          return (
            <li key={day} className="px-4 py-3">
              <h3 className="font-medium first-letter:uppercase">{dayName(day)}</h3>
              {activities.length === 0 ? (
                <p className="text-sm text-muted">Sin planes</p>
              ) : (
                <ul>{activities.map((a) => row(a, a.time || "Sin hora"))}</ul>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
