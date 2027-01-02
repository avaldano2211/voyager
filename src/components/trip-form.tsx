"use client";

import { useState } from "react";
import {
  amountToText,
  CURRENCIES,
  parseAmount,
  SCENES,
  validateTrip,
  type SceneName,
  type TripDetails,
} from "@/lib/trips";
import { Scene } from "./scene";
import { Field, Form, Modal } from "./ui";

export function TripForm({
  initial,
  onSave,
  onClose,
}: {
  initial?: TripDetails;
  /** Returns false when the trip could not be saved. */
  onSave: (details: TripDetails) => boolean;
  onClose: () => void;
}) {
  const [start, setStart] = useState(initial?.start ?? "");
  const [currency, setCurrency] = useState(initial?.currency ?? "EUR");

  return (
    <Modal title={initial ? "Editar viaje" : "Nuevo viaje"} onClose={onClose}>
      <Form
        submitLabel={initial ? "Guardar cambios" : "Crear viaje"}
        onDone={onClose}
        onSave={(value) => {
          const budget = value("budget") === "" ? 0 : parseAmount(value("budget"));
          if (budget === null)
            return "Escribe el presupuesto sin separador de miles, por ejemplo 1200 o 1200,50.";
          const details: TripDetails = {
            name: value("name"),
            destination: value("destination"),
            start: value("start"),
            end: value("end"),
            currency,
            budget,
            scene: value("scene") as SceneName,
          };
          return validateTrip(details) ?? onSave(details);
        }}
      >
        <Field label="Nombre del viaje" wide>
          <input name="name" className="field" maxLength={80} defaultValue={initial?.name} />
        </Field>
        <Field label="Destino (opcional)" wide>
          <input name="destination" className="field" maxLength={80} defaultValue={initial?.destination} />
        </Field>
        <Field label="Ida">
          <input
            name="start"
            type="date"
            className="field"
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
        </Field>
        <Field label="Vuelta">
          <input name="end" type="date" className="field" min={start || undefined} defaultValue={initial?.end} />
        </Field>
        <Field label="Presupuesto (opcional)">
          <input
            name="budget"
            inputMode="decimal"
            className="field"
            defaultValue={initial?.budget ? amountToText(initial.budget) : ""}
          />
        </Field>
        <Field label="Moneda">
          <select className="field" value={currency} onChange={(event) => setCurrency(event.target.value)}>
            {CURRENCIES.map((code) => (
              <option key={code}>{code}</option>
            ))}
          </select>
        </Field>
        {initial && currency !== initial.currency && (
          <p className="col-span-2 text-muted">
            Los importes no se convierten: 100 {initial.currency} pasarán a ser 100 {currency}.
          </p>
        )}
        <fieldset className="col-span-2">
          <legend className="mb-1 font-medium">Cartel del viaje</legend>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(SCENES).map(([key, label]) => (
              <label key={key} className="cursor-pointer">
                <input
                  type="radio"
                  name="scene"
                  value={key}
                  defaultChecked={key === (initial?.scene ?? "playa")}
                  className="peer sr-only"
                />
                <span className="block aspect-[8/5] overflow-hidden rounded-md outline-offset-2 peer-checked:outline-3 peer-checked:outline-accent peer-focus-visible:outline-3 peer-focus-visible:outline-foreground">
                  <Scene name={key as SceneName} />
                </span>
                <span className="peer-checked:font-semibold">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </Form>
    </Modal>
  );
}
