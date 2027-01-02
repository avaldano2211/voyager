"use client";

import { removeItem, saveItem } from "@/lib/store";
import { formatDate, isDate, tripDays, type Activity, type Trip } from "@/lib/trips";
import { Field, Form, Modal } from "./ui";

export function ActivityForm({
  trip,
  activity,
  onClose,
  onSaved,
}: {
  trip: Trip;
  activity: Activity;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const days = tripDays(trip.start, trip.end);
  const exists = trip.activities.some((a) => a.id === activity.id);
  return (
    <Modal title={exists ? activity.title : "Nueva actividad"} onClose={onClose}>
      <Form
        submitLabel="Guardar actividad"
        onDone={onClose}
        onRemove={
          exists ? () => removeItem(trip.id, "activities", activity, activity.title) : undefined
        }
        onSave={(value) => {
          if (!value("title")) return "Escribe qué vais a hacer.";
          if (!isDate(value("date"))) return "Elige el día.";
          const saved = saveItem(trip.id, "activities", {
            id: activity.id,
            title: value("title"),
            date: value("date"),
            time: value("time"),
            place: value("place"),
            // Another place was typed, so the point on the map is no longer right.
            spot: value("place") === activity.place ? activity.spot : null,
            notes: value("notes"),
          });
          if (saved) onSaved?.();
          return saved;
        }}
      >
        <Field label="Qué" wide>
          <input name="title" className="field" maxLength={120} defaultValue={activity.title} />
        </Field>
        <Field label="Día">
          <select name="date" className="field" defaultValue={activity.date}>
            {(days.includes(activity.date) ? days : [activity.date, ...days]).map((day) => (
              <option key={day} value={day}>
                {formatDate(day, { weekday: "short", day: "numeric", month: "short" })}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Hora (opcional)">
          <input name="time" type="time" className="field" defaultValue={activity.time} />
        </Field>
        <Field label="Lugar (opcional, para verlo en el mapa)" wide>
          <input name="place" className="field" maxLength={200} defaultValue={activity.place} />
        </Field>
        <Field label="Notas (opcional)" wide>
          <textarea name="notes" rows={3} className="field py-2" maxLength={2000} defaultValue={activity.notes} />
        </Field>
      </Form>
    </Modal>
  );
}
