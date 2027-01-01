"use client";

import { useState } from "react";
import { newId, updateTrip } from "@/lib/store";
import {
  CATEGORIES,
  formatMoney,
  parseAmount,
  totalSpent,
  type Trip,
} from "@/lib/trips";
import { ErrorText, SAVE_ERROR } from "./messages";

export function Budget({ trip }: { trip: Trip }) {
  const [error, setError] = useState("");
  const spent = totalSpent(trip);
  const left = trip.budget - spent;
  const money = (cents: number) => formatMoney(cents, trip.currency);

  function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const concept = String(data.get("concept")).trim();
    const amount = parseAmount(String(data.get("amount")));
    if (!concept) return setError("Escribe en qué se gasta.");
    if (!amount)
      return setError("Escribe el importe sin separador de miles, por ejemplo 45 o 45,50.");
    const expense = {
      id: newId(),
      concept,
      category: String(data.get("category")),
      amount,
    };
    const saved = updateTrip(trip.id, (current) => ({
      ...current,
      expenses: [...current.expenses, expense],
    }));
    setError(saved ? "" : SAVE_ERROR);
    if (!saved) return;
    form.reset();
    (form.elements.namedItem("concept") as HTMLInputElement).focus();
  }

  function remove(id: string) {
    const saved = updateTrip(trip.id, (current) => ({
      ...current,
      expenses: current.expenses.filter((e) => e.id !== id),
    }));
    setError(saved ? "" : SAVE_ERROR);
  }

  return (
    <section className="grid min-w-0 gap-4">
      <h2 className="text-xl font-semibold">Presupuesto</h2>

      <div>
        <p className="text-2xl font-semibold tabular-nums">{money(spent)}</p>
        {trip.budget > 0 ? (
          <>
            <p className={left < 0 ? "text-danger" : "text-muted"}>
              {left < 0
                ? `Te pasas ${money(-left)} de ${money(trip.budget)}`
                : `Quedan ${money(left)} de ${money(trip.budget)}`}
            </p>
            <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-line">
              <div
                className={`h-full ${left < 0 ? "bg-danger" : "bg-accent"}`}
                style={{ width: `${Math.min(100, (spent / trip.budget) * 100)}%` }}
              />
            </div>
          </>
        ) : (
          <p className="text-muted">
            Gastado. Para fijar un presupuesto, edita el viaje.
          </p>
        )}
      </div>

      <form onSubmit={add} noValidate className="grid grid-cols-2 gap-3">
        <label className="col-span-2 grid gap-1 text-sm">
          Gasto
          <input name="concept" className="field" maxLength={80} />
        </label>
        <label className="grid min-w-0 gap-1 text-sm">
          Importe ({trip.currency})
          <input name="amount" inputMode="decimal" className="field" />
        </label>
        <label className="grid min-w-0 gap-1 text-sm">
          Categoría
          <select name="category" className="field">
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <div className="col-span-2 grid justify-items-start gap-2">
          <ErrorText>{error}</ErrorText>
          <button className="button">Añadir gasto</button>
        </div>
      </form>

      {trip.expenses.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {trip.expenses.map((expense) => (
            <li key={expense.id} className="flex items-center gap-2 py-1 pr-1 pl-4">
              <span className="min-w-0 flex-1">
                <span className="block break-words">{expense.concept}</span>
                <span className="block text-sm text-muted">{expense.category}</span>
              </span>
              <span className="tabular-nums">{money(expense.amount)}</span>
              <button
                className="button-quiet text-sm"
                aria-label={`Quitar ${expense.concept}`}
                onClick={() => remove(expense.id)}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
