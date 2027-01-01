"use client";

import { useEffect, useState } from "react";
import { encodeTrip, withoutCodes } from "@/lib/share";
import type { Trip } from "@/lib/trips";
import { Modal } from "./ui";

export function ShareDialog({ trip, onClose }: { trip: Trip; onClose: () => void }) {
  const [codes, setCodes] = useState(false);
  const [link, setLink] = useState("");
  const [result, setResult] = useState("");

  useEffect(() => {
    let current = true;
    void encodeTrip(codes ? trip : withoutCodes(trip)).then((code) => {
      if (current) setLink(`${location.origin}/compartir#${code}`);
    });
    return () => {
      current = false;
    };
  }, [trip, codes]);

  const hasCodes = trip.bookings.some((b) => b.code);
  const copy = () =>
    navigator.clipboard.writeText(link).then(
      () => setResult("Enlace copiado."),
      () => setResult("No se ha podido copiar. Selecciona el enlace y cópialo a mano."),
    );

  return (
    <Modal title="Compartir viaje" onClose={onClose}>
      <div className="grid gap-4">
        <p>
          Quien abra el enlace verá el viaje entero (plan, gastos y notas) y podrá
          guardar su propia copia. Los cambios que hagas después no le llegarán.
        </p>
        {hasCodes && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input
              type="checkbox"
              checked={codes}
              onChange={(event) => {
                setCodes(event.target.checked);
                setResult("");
              }}
              className="size-5 shrink-0 accent-accent"
            />
            Incluir también los códigos de las reservas
          </label>
        )}
        <input
          readOnly
          aria-label="Enlace del viaje"
          className="field"
          value={link}
          onFocus={(event) => event.target.select()}
        />
        {link.length > 4000 && (
          <p className="text-muted">
            Este enlace es muy largo y algunas aplicaciones pueden cortarlo. Si
            falla, usa «Descargar copia» en Mis viajes y envía el archivo.
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button className="button" disabled={!link} onClick={copy}>
            Copiar enlace
          </button>
          {typeof navigator.share === "function" && (
            <button
              className="button-outline"
              disabled={!link}
              onClick={() =>
                // Rejects when the person closes the menu, which is fine.
                navigator.share({ title: trip.name, url: link }).catch(() => {})
              }
            >
              Enviar a una app
            </button>
          )}
        </div>
        <p role="status">{result}</p>
      </div>
    </Modal>
  );
}
