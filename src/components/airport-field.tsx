"use client";

import { useEffect, useId, useState } from "react";
import { loadAirports, searchAirports, type Airport } from "@/lib/airports";

const nameOf = (airport: Airport) => `${airport.city} (${airport.code})`;

/** A text box that suggests airports while typing. */
export function AirportField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Airport | null;
  onChange: (airport: Airport | null) => void;
}) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const [options, setOptions] = useState<Airport[]>([]);
  const [active, setActive] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!text) return;
    let stale = false;
    loadAirports().then(
      (airports) => {
        if (stale) return;
        const found = searchAirports(airports, text);
        setOptions(found);
        setActive(0);
        setNote(found.length === 0 && text.trim().length > 2 ? "Ningún aeropuerto con ese nombre." : "");
      },
      () => {
        if (!stale) setNote("No se ha podido cargar la lista de aeropuertos.");
      },
    );
    return () => {
      stale = true;
    };
  }, [text]);

  const open = Boolean(text) && options.length > 0;
  function choose(airport: Airport) {
    onChange(airport);
    setText(null);
    setOptions([]);
  }

  return (
    <div className="relative grid min-w-0 content-start gap-1">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        className="field"
        placeholder="Ciudad o código"
        value={text ?? (value ? nameOf(value) : "")}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          setText(event.target.value);
          setNote("");
          if (!event.target.value) setOptions([]);
          if (value) onChange(null);
        }}
        onBlur={() => {
          // Leaving with text typed takes the first suggestion, as Enter does.
          if (open) choose(options[active]);
        }}
        onKeyDown={(event) => {
          if (!open) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const step = event.key === "ArrowDown" ? 1 : -1;
            setActive((active + step + options.length) % options.length);
          } else if (event.key === "Enter") {
            event.preventDefault();
            choose(options[active]);
          } else if (event.key === "Escape") setOptions([]);
        }}
      />
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          className="absolute top-full z-10 mt-1 max-h-80 w-full min-w-64 overflow-y-auto rounded-md border border-line bg-surface shadow-lg"
        >
          {options.map((airport, i) => (
            <li
              key={airport.code}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              className="cursor-pointer px-3 py-2 aria-selected:bg-background"
              // Before the blur of the text box, which would close the list.
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(airport)}
            >
              <span className="block font-semibold">{nameOf(airport)}</span>
              <span className="block text-muted">
                {airport.name}, {airport.country}
              </span>
            </li>
          ))}
        </ul>
      )}
      {note && (
        <p role="status" className="text-muted">
          {note}
        </p>
      )}
    </div>
  );
}
