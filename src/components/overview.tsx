"use client";

import { settle } from "@/lib/split";
import {
  activitiesOn,
  byDateAndTime,
  formatMoney,
  phase,
  today,
  totalSpent,
  type Trip,
} from "@/lib/trips";
import { BookingRow } from "./bookings";
import { dayName } from "./plan";
import { Progress } from "./ui";

export function Overview({ trip }: { trip: Trip }) {
  const now = today();
  const when = phase(trip, now);
  const day = when === "current" ? now : trip.start;
  const activities = activitiesOn(trip, day);
  const bookings = trip.bookings
    .filter((b) => when === "past" || !b.date || b.date >= now)
    .sort(byDateAndTime)
    .slice(0, 3);
  const spent = totalSpent(trip);
  const packed = trip.packing.filter((item) => item.done).length;
  const debts = settle(trip).length;

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
      <div className="grid min-w-0 gap-8">
        <section className="grid gap-3">
          <h2 className="title">{when === "current" ? "Hoy" : "El primer día"}</h2>
          <p className="text-muted first-letter:uppercase">{dayName(day)}</p>
          {activities.length === 0 ? (
            <p className="text-muted">Sin planes para este día. Añádelos en la pestaña Plan.</p>
          ) : (
            <ol className="panel divide-y divide-line">
              {activities.map((a) => (
                <li key={a.id} className="flex gap-4 px-4 py-3">
                  <span className="w-16 shrink-0 font-semibold tabular-nums">{a.time || "Sin hora"}</span>
                  <span className="min-w-0 break-words">{a.title}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        {bookings.length > 0 && (
          <section className="grid gap-3">
            <h2 className="title">{when === "past" ? "Reservas" : "Próximas reservas"}</h2>
            <ul className="panel divide-y divide-line">
              {bookings.map((b) => (
                <BookingRow key={b.id} trip={trip} booking={b} />
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="grid min-w-0 gap-8">
        <section className="grid gap-2">
          <h2 className="title">Gastos</h2>
          <p className="text-lg tabular-nums">
            {formatMoney(spent, trip.currency)}
            {trip.budget > 0 && ` de ${formatMoney(trip.budget, trip.currency)}`}
          </p>
          {trip.budget > 0 && <Progress value={spent / trip.budget} over={spent > trip.budget} />}
          {debts > 0 && (
            <p className="text-muted">
              {debts === 1 ? "Queda 1 pago" : `Quedan ${debts} pagos`} para estar en paz.
            </p>
          )}
        </section>
        <section className="grid gap-2">
          <h2 className="title">Maleta</h2>
          {trip.packing.length === 0 ? (
            <p className="text-muted">Aún no hay lista. Créala en la pestaña Maleta.</p>
          ) : (
            <>
              <p className="text-lg tabular-nums">
                {packed === trip.packing.length
                  ? "Todo listo"
                  : `${packed} de ${trip.packing.length} cosas listas`}
              </p>
              <Progress value={packed / trip.packing.length} />
            </>
          )}
        </section>
        {trip.notes && (
          <section className="grid gap-2">
            <h2 className="title">Notas</h2>
            <p className="line-clamp-6 break-words whitespace-pre-line">{trip.notes}</p>
          </section>
        )}
      </div>
    </div>
  );
}
