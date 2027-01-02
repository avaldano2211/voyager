"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SAVE_ERROR } from "@/lib/store";

export function ErrorText({ children }: { children: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-danger">
      {children}
    </p>
  );
}

export function Unreadable() {
  return (
    <p role="alert" className="text-danger">
      No se pueden leer los viajes guardados en este navegador. No se ha borrado
      nada.
    </p>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-xl bg-background p-5 text-foreground sm:my-auto sm:rounded-xl sm:p-6"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 className="title min-w-0 pt-2 break-words">{title}</h2>
        <button type="button" className="button-quiet -mr-3" onClick={onClose}>
          Cerrar
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Field({
  label,
  wide,
  children,
}: {
  label: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={`grid min-w-0 content-start gap-1 ${wide ? "col-span-2" : ""}`}>
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}

export type Values = (key: string) => string;

/**
 * A two-column form. `onSave` returns a message when something is wrong, or
 * whether it was saved.
 */
export function Form({
  submitLabel,
  onSave,
  onDone,
  onRemove,
  children,
}: {
  submitLabel: string;
  onSave: (values: Values, data: FormData) => string | boolean;
  onDone: () => void;
  onRemove?: () => void;
  children: ReactNode;
}) {
  const [error, setError] = useState("");
  return (
    <form
      noValidate
      className="grid grid-cols-2 gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const result = onSave((key) => String(data.get(key) ?? "").trim(), data);
        if (result === true) onDone();
        else setError(result || SAVE_ERROR);
      }}
    >
      {children}
      <div className="col-span-2 grid gap-3">
        <ErrorText>{error}</ErrorText>
        <div className="flex flex-wrap justify-between gap-2">
          <button className="button">{submitLabel}</button>
          {onRemove && (
            <button
              type="button"
              className="button-quiet text-danger"
              onClick={() => {
                onRemove();
                onDone();
              }}
            >
              Quitar
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

export function Progress({ value, over }: { value: number; over?: boolean }) {
  return (
    <div aria-hidden className="h-2 overflow-hidden rounded-full bg-line">
      <div
        className={`h-full ${over ? "bg-danger" : "bg-accent"}`}
        style={{ width: `${Math.min(100, value * 100)}%` }}
      />
    </div>
  );
}

export function download(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Give the browser time to start reading it.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const fileName = (name: string) =>
  name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase() || "viaje";
