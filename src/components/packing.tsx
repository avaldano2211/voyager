"use client";

import { useState } from "react";
import { suggestPacking } from "@/lib/packing";
import { newId, removeItem, SAVE_ERROR, saveItem, updateTrip } from "@/lib/store";
import { showToast } from "@/lib/toast";
import { SCENES, tripDays, type Trip } from "@/lib/trips";
import { ErrorText, Field, Progress } from "./ui";

export function Packing({ trip }: { trip: Trip }) {
  const [error, setError] = useState("");
  const done = trip.packing.filter((item) => item.done).length;
  const have = new Set(trip.packing.map((item) => item.text.toLowerCase()));
  const missing = suggestPacking(trip.scene, tripDays(trip.start, trip.end).length).filter(
    (text) => !have.has(text.toLowerCase()),
  );

  function suggest() {
    const saved = updateTrip(trip.id, (current) => ({
      ...current,
      packing: [...current.packing, ...missing.map((text) => ({ id: newId(), text, done: false }))],
    }));
    showToast(saved ? `Añadido a la maleta: ${missing.length}` : SAVE_ERROR);
  }

  return (
    <section className="grid max-w-3xl gap-5">
      <div className="grid gap-2">
        <h2 className="title">Maleta</h2>
        {trip.packing.length > 0 && (
          <>
            <p className="text-muted">
              {done === trip.packing.length
                ? "Todo listo. ¡Buen viaje!"
                : `${done} de ${trip.packing.length} cosas listas`}
            </p>
            <Progress value={done / trip.packing.length} />
          </>
        )}
      </div>

      <form
        noValidate
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const text = String(new FormData(form).get("item")).trim();
          if (!text) return setError("Escribe qué quieres llevar.");
          if (have.has(text.toLowerCase())) return setError("Eso ya está en la lista.");
          const saved = saveItem(trip.id, "packing", { id: newId(), text, done: false });
          setError(saved ? "" : SAVE_ERROR);
          if (saved) form.reset();
        }}
      >
        <div className="flex-1">
          <Field label="Añadir a la maleta">
            <input name="item" className="field" maxLength={80} autoComplete="off" />
          </Field>
        </div>
        <button className="button">Añadir</button>
      </form>
      <ErrorText>{error}</ErrorText>

      {trip.packing.length > 0 && (
        <ul className="panel divide-y divide-line sm:columns-2 sm:gap-0 sm:divide-y-0 sm:p-2">
          {trip.packing.map((item) => (
            <li key={item.id} className="flex break-inside-avoid items-center pl-4 sm:pl-2">
              <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => {
                    if (!saveItem(trip.id, "packing", { ...item, done: !item.done })) showToast(SAVE_ERROR);
                  }}
                  className="size-5 shrink-0 accent-accent"
                />
                <span className={`min-w-0 break-words ${item.done ? "text-muted line-through" : ""}`}>
                  {item.text}
                </span>
              </label>
              <button
                className="button-quiet"
                aria-label={`Quitar ${item.text}`}
                onClick={() => removeItem(trip.id, "packing", item, item.text)}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}

      {missing.length > 0 && (
        <div className="grid justify-items-start gap-2">
          <p className="text-muted">
            Lista sugerida para la duración de este viaje y su cartel ({SCENES[trip.scene].toLowerCase()}).
            Revísala: no conoce el tiempo que hará ni tus necesidades.
          </p>
          <button className="button-outline" onClick={suggest}>
            {trip.packing.length === 0 ? "Crear lista sugerida" : `Añadir sugerencias (${missing.length})`}
          </button>
        </div>
      )}
    </section>
  );
}
