"use client";

import { useState } from "react";
import { SAVE_ERROR, updateTrip } from "@/lib/store";
import type { Trip } from "@/lib/trips";
import { ErrorText } from "./ui";

export function Notes({ trip }: { trip: Trip }) {
  const [error, setError] = useState("");
  return (
    <section className="grid max-w-3xl gap-3">
      <h2 className="title">
        <label htmlFor="notes">Notas</label>
      </h2>
      <textarea
        id="notes"
        rows={14}
        maxLength={20000}
        className="field py-3 leading-relaxed"
        value={trip.notes}
        onChange={(event) => {
          const notes = event.target.value;
          setError(updateTrip(trip.id, (current) => ({ ...current, notes })) ? "" : SAVE_ERROR);
        }}
      />
      <p className="text-sm text-muted">Se guarda solo mientras escribes.</p>
      <ErrorText>{error}</ErrorText>
    </section>
  );
}
