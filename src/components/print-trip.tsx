import {
  activitiesOn,
  BOOKING_KINDS,
  byDateAndTime,
  formatDate,
  formatMoney,
  formatRange,
  totalSpent,
  tripDays,
  type Trip,
} from "@/lib/trips";

/** The whole trip on one page: used for printing and for shared links. */
export function TripDocument({ trip }: { trip: Trip }) {
  return (
    <div className="grid gap-8">
      {trip.bookings.length > 0 && (
        <section>
          <h2 className="title mb-2">Reservas</h2>
          <ul className="divide-y divide-line">
            {[...trip.bookings].sort(byDateAndTime).map((b) => (
              <li key={b.id} className="break-inside-avoid py-2 break-words">
                <strong className="font-semibold">
                  {BOOKING_KINDS[b.kind]}: {b.title}
                </strong>
                {b.date && `. ${formatDate(b.date)}`}
                {b.time && `, ${b.time}`}
                {b.code && `. Código: ${b.code}`}
                {b.place && <span className="block text-muted">{b.place}</span>}
                {b.notes && <span className="block whitespace-pre-line text-muted">{b.notes}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className="title mb-2">Plan</h2>
        <ol className="divide-y divide-line">
          {tripDays(trip.start, trip.end).map((day, i) => (
            <li key={day} className="break-inside-avoid py-3">
              <h3 className="subtitle">
                Día {i + 1}, {formatDate(day, { weekday: "long", day: "numeric", month: "long" })}
              </h3>
              {activitiesOn(trip, day).map((a) => (
                <div key={a.id} className="flex gap-4 py-1">
                  <span className="w-16 shrink-0 tabular-nums">{a.time || "Sin hora"}</span>
                  <span className="min-w-0 break-words">
                    {a.title}
                    {a.place && <span className="block text-muted">{a.place}</span>}
                    {a.notes && <span className="block whitespace-pre-line text-muted">{a.notes}</span>}
                  </span>
                </div>
              ))}
              {activitiesOn(trip, day).length === 0 && <p className="text-muted">Sin planes</p>}
            </li>
          ))}
        </ol>
      </section>
      {trip.expenses.length > 0 && (
        <p>
          Gastos apuntados: {formatMoney(totalSpent(trip), trip.currency)}
          {trip.budget > 0 && ` de ${formatMoney(trip.budget, trip.currency)}`}
        </p>
      )}
      {trip.notes && (
        <section>
          <h2 className="title mb-2">Notas</h2>
          <p className="break-words whitespace-pre-line">{trip.notes}</p>
        </section>
      )}
    </div>
  );
}

export function PrintTrip({ trip }: { trip: Trip }) {
  return (
    <div className="hidden print:block">
      <h1 className="font-display text-5xl font-bold">{trip.name}</h1>
      <p className="mb-8">
        {trip.destination && `${trip.destination}, `}
        {formatRange(trip.start, trip.end)}
      </p>
      <TripDocument trip={trip} />
    </div>
  );
}
