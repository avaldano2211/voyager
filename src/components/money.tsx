"use client";

import { useState } from "react";
import { settle } from "@/lib/split";
import { newId, removeItem, SAVE_ERROR, saveItem } from "@/lib/store";
import {
  amountToText,
  CATEGORIES,
  formatMoney,
  parseAmount,
  spentByCategory,
  totalSpent,
  tripDays,
  type Expense,
  type Trip,
} from "@/lib/trips";
import { ErrorText, Field, Form, Modal, Progress } from "./ui";

export function Money({ trip }: { trip: Trip }) {
  const [editing, setEditing] = useState<Expense | null>(null);
  const spent = totalSpent(trip);
  const left = trip.budget - spent;
  const money = (cents: number) => formatMoney(cents, trip.currency);
  const name = (id: string) => trip.travelers.find((t) => t.id === id)?.name;
  const categories = spentByCategory(trip);

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[3fr_2fr]">
      <section className="grid min-w-0 gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="title">Gastos</h2>
          <button
            className="button"
            onClick={() =>
              setEditing({
                id: newId(),
                concept: "",
                category: CATEGORIES[0],
                amount: 0,
                paidBy: trip.travelers[0]?.id ?? "",
                sharedBy: [],
              })
            }
          >
            Añadir gasto
          </button>
        </div>
        <div className="grid gap-2">
          <p className="font-display text-5xl leading-none font-bold tabular-nums">{money(spent)}</p>
          {trip.budget > 0 ? (
            <>
              <p className={left < 0 ? "text-danger" : "text-muted"}>
                {left < 0
                  ? `Te pasas ${money(-left)} de ${money(trip.budget)}`
                  : `Quedan ${money(left)} de ${money(trip.budget)}`}
              </p>
              <Progress value={spent / trip.budget} over={left < 0} />
            </>
          ) : (
            <p className="text-muted">Para fijar un presupuesto, edita el viaje.</p>
          )}
          {spent > 0 && (
            <p className="text-muted">
              Media por día: {money(Math.round(spent / tripDays(trip.start, trip.end).length))}
            </p>
          )}
        </div>
        {trip.expenses.length > 0 && (
          <ul className="panel divide-y divide-line">
            {trip.expenses.map((expense) => {
              const shared = expense.sharedBy.map(name).filter(Boolean);
              const payer = name(expense.paidBy);
              return (
                <li key={expense.id} className="flex items-center gap-3 py-2 pr-1 pl-4">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium break-words">{expense.concept}</span>
                    <span className="block text-muted break-words">
                      {expense.category}
                      {payer && `. Pagó ${payer}`}
                      {payer && (shared.length > 0 ? ` para ${shared.join(", ")}` : " para todos")}
                    </span>
                  </span>
                  <span className="tabular-nums">{money(expense.amount)}</span>
                  <button
                    className="button-quiet"
                    aria-label={`Editar ${expense.concept}`}
                    onClick={() => setEditing(expense)}
                  >
                    Editar
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="grid min-w-0 gap-10">
        {categories.length > 0 && (
          <section className="grid gap-3">
            <h2 className="title">En qué se va</h2>
            <ul className="grid gap-3">
              {categories.map(({ category, amount }) => (
                <li key={category} className="grid gap-1">
                  <span className="flex justify-between gap-4">
                    <span>{category}</span>
                    <span className="tabular-nums">{money(amount)}</span>
                  </span>
                  <Progress value={amount / categories[0].amount} />
                </li>
              ))}
            </ul>
          </section>
        )}
        <Travelers trip={trip} />
      </div>

      {editing && (
        <ExpenseForm trip={trip} expense={editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

function Travelers({ trip }: { trip: Trip }) {
  const [error, setError] = useState("");
  const payments = settle(trip);
  const name = (id: string) => trip.travelers.find((t) => t.id === id)?.name ?? "";
  const unpaid = trip.expenses.filter((e) => !name(e.paidBy)).length;

  return (
    <section className="grid gap-4">
      <h2 className="title">Quién debe a quién</h2>
      {trip.travelers.length < 2 ? (
        <p className="text-muted">
          Añade a los viajeros y apunta quién paga cada gasto. Voyager calcula cómo
          quedar en paz.
        </p>
      ) : payments.length === 0 ? (
        <p>Nadie debe nada.</p>
      ) : (
        <ul className="panel divide-y divide-line">
          {payments.map((p) => (
            <li key={p.from + p.to} className="flex justify-between gap-4 px-4 py-3">
              <span className="min-w-0 break-words">
                <strong className="font-semibold">{name(p.from)}</strong> paga a{" "}
                <strong className="font-semibold">{name(p.to)}</strong>
              </span>
              <span className="tabular-nums">{formatMoney(p.amount, trip.currency)}</span>
            </li>
          ))}
        </ul>
      )}
      {trip.travelers.length > 1 && unpaid > 0 && (
        <p className="text-muted">
          {unpaid === 1 ? "Un gasto no cuenta" : `${unpaid} gastos no cuentan`} aquí porque no
          dice quién pagó.
        </p>
      )}

      {trip.travelers.length > 0 && (
        <ul aria-label="Viajeros" className="flex flex-wrap gap-2">
          {trip.travelers.map((t) => (
            <li key={t.id} className="flex items-center rounded-md border border-line bg-surface pl-3">
              <span className="break-all">{t.name}</span>
              <button
                className="button-quiet"
                aria-label={`Quitar a ${t.name}`}
                onClick={() => {
                  // Removing them would silently change what the others owe.
                  if (trip.expenses.some((e) => e.paidBy === t.id || e.sharedBy.includes(t.id)))
                    return setError(`${t.name} aparece en algún gasto. Cambia antes esos gastos.`);
                  setError("");
                  removeItem(trip.id, "travelers", t, t.name);
                }}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        noValidate
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const added = String(new FormData(form).get("traveler")).trim();
          if (!added) return setError("Escribe un nombre.");
          if (trip.travelers.some((t) => t.name.toLowerCase() === added.toLowerCase()))
            return setError(`${added} ya está en la lista.`);
          const saved = saveItem(trip.id, "travelers", { id: newId(), name: added });
          setError(saved ? "" : SAVE_ERROR);
          if (saved) form.reset();
        }}
      >
        <div className="flex-1">
          <Field label="Añadir viajero">
            <input name="traveler" className="field" maxLength={40} autoComplete="off" />
          </Field>
        </div>
        <button className="button-outline">Añadir</button>
      </form>
      <ErrorText>{error}</ErrorText>
    </section>
  );
}

function ExpenseForm({ trip, expense, onClose }: { trip: Trip; expense: Expense; onClose: () => void }) {
  const everyone = trip.travelers.map((t) => t.id);
  const shared = expense.sharedBy.length > 0 ? expense.sharedBy : everyone;
  const isNew = expense.concept === "";
  return (
    <Modal title={expense.concept || "Nuevo gasto"} onClose={onClose}>
      <Form
        submitLabel="Guardar gasto"
        onDone={onClose}
        onRemove={isNew ? undefined : () => removeItem(trip.id, "expenses", expense, expense.concept)}
        onSave={(value, data) => {
          const amount = parseAmount(value("amount"));
          if (!value("concept")) return "Escribe en qué se gasta.";
          if (!amount) return "Escribe el importe sin separador de miles, por ejemplo 45 o 45,50.";
          const chosen = data.getAll("sharedBy").map(String);
          if (everyone.length > 0 && chosen.length === 0) return "Elige para quién es el gasto.";
          return saveItem(trip.id, "expenses", {
            id: expense.id,
            concept: value("concept"),
            category: value("category"),
            amount,
            paidBy: value("paidBy"),
            // Everyone is saved as an empty list, so people added later count too.
            sharedBy: chosen.length === everyone.length ? [] : chosen,
          });
        }}
      >
        <Field label="En qué" wide>
          <input name="concept" className="field" maxLength={80} defaultValue={expense.concept} />
        </Field>
        <Field label={`Importe (${trip.currency})`}>
          <input
            name="amount"
            inputMode="decimal"
            className="field"
            defaultValue={expense.amount ? amountToText(expense.amount) : ""}
          />
        </Field>
        <Field label="Categoría">
          <select name="category" className="field" defaultValue={expense.category}>
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </Field>
        {trip.travelers.length > 0 && (
          <>
            <Field label="Quién pagó" wide>
              <select name="paidBy" className="field" defaultValue={expense.paidBy}>
                <option value="">Sin indicar</option>
                {trip.travelers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </Field>
            <fieldset className="col-span-2">
              <legend className="font-medium">Para quién</legend>
              <div className="flex flex-wrap gap-x-5">
                {trip.travelers.map((t) => (
                  <label key={t.id} className="flex min-h-11 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      name="sharedBy"
                      value={t.id}
                      defaultChecked={shared.includes(t.id)}
                      className="size-5 accent-accent"
                    />
                    <span className="break-all">{t.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}
      </Form>
    </Modal>
  );
}
