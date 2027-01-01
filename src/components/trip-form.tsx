"use client";

import { useState } from "react";
import {
  amountToText,
  CURRENCIES,
  parseAmount,
  validateTrip,
  type TripDetails,
} from "@/lib/trips";
import { ErrorText, SAVE_ERROR } from "./messages";

export function TripForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: TripDetails;
  submitLabel: string;
  /** Returns false when the trip could not be saved. */
  onSubmit: (details: TripDetails) => boolean;
  onCancel: () => void;
}) {
  const [error, setError] = useState("");
  const [start, setStart] = useState(initial?.start ?? "");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const budget = text("budget") === "" ? 0 : parseAmount(text("budget"));
    if (budget === null) {
      setError("Escribe el presupuesto sin separador de miles, por ejemplo 1200 o 1200,50.");
      return;
    }
    const details: TripDetails = {
      name: text("name"),
      destination: text("destination"),
      start: text("start"),
      end: text("end"),
      currency: text("currency"),
      budget,
    };
    const problem = validateTrip(details);
    if (problem) setError(problem);
    else if (!onSubmit(details)) setError(SAVE_ERROR);
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid gap-4 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2 sm:p-6"
    >
      <label className="grid gap-1">
        Nombre del viaje
        <input name="name" className="field" maxLength={80} defaultValue={initial?.name} autoFocus />
      </label>
      <label className="grid gap-1">
        Destino (opcional)
        <input name="destination" className="field" maxLength={80} defaultValue={initial?.destination} />
      </label>
      <label className="grid gap-1">
        Ida
        <input
          name="start"
          type="date"
          className="field"
          value={start}
          onChange={(event) => setStart(event.target.value)}
        />
      </label>
      <label className="grid gap-1">
        Vuelta
        <input name="end" type="date" className="field" min={start || undefined} defaultValue={initial?.end} />
      </label>
      <label className="grid gap-1">
        Presupuesto (opcional)
        <input
          name="budget"
          inputMode="decimal"
          className="field"
          defaultValue={initial?.budget ? amountToText(initial.budget) : ""}
        />
      </label>
      <label className="grid gap-1">
        Moneda
        <select name="currency" className="field" defaultValue={initial?.currency ?? "EUR"}>
          {CURRENCIES.map((code) => (
            <option key={code}>{code}</option>
          ))}
        </select>
      </label>
      <div className="grid gap-3 sm:col-span-2">
        <ErrorText>{error}</ErrorText>
        <div className="flex flex-wrap gap-2">
          <button className="button">{submitLabel}</button>
          <button type="button" className="button-quiet" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </div>
    </form>
  );
}
