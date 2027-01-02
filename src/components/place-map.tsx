"use client";

import "leaflet/dist/leaflet.css";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import { useEffect, useRef, useState } from "react";

export type Point = { id: string; name: string; label: string; lat: number; lon: number };

/** The same points are also in a list next to the map, for keyboard and screen reader. */
export function PlaceMap({
  points,
  label,
  selected,
  onSelect,
  onSearchHere,
}: {
  points: Point[];
  label: string;
  selected?: string;
  onSelect?: (id: string) => void;
  onSearchHere?: (center: { lat: number; lon: number }) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<{ L: typeof import("leaflet"); map: LeafletMap; layer: LayerGroup }>();
  const [moved, setMoved] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let gone = false;
    let made: LeafletMap | undefined;
    import("leaflet").then(
      ({ default: L }) => {
        if (gone || !box.current) return;
        // Zooming with the wheel would trap people who only want to scroll the page.
        made = L.map(box.current, { scrollWheelZoom: false });
        made.attributionControl.setPrefix(false);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution:
            '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>',
        }).addTo(made);
        made.on("dragend", () => setMoved(true));
        setMap({ L, map: made, layer: L.layerGroup().addTo(made) });
      },
      () => setFailed(true),
    );
    return () => {
      gone = true;
      made?.remove();
    };
  }, []);

  // Frame the points only when they change, not when one is selected.
  const places = points.map((p) => `${p.lat},${p.lon}`).join(" ");
  useEffect(() => {
    if (!map || !places) return;
    const all = places.split(" ").map((p) => p.split(",").map(Number) as [number, number]);
    map.map.fitBounds(all, { padding: [30, 30], maxZoom: 16, animate: false });
  }, [map, places]);

  useEffect(() => {
    if (!map) return;
    const { L, layer } = map;
    layer.clearLayers();
    for (const point of points) {
      const pin = document.createElement("span");
      pin.textContent = point.label;
      pin.className = `map-pin ${point.id === selected ? "map-pin-selected" : ""}`;
      const marker = L.marker([point.lat, point.lon], {
        icon: L.divIcon({ html: pin, className: "", iconSize: [28, 28] }),
        keyboard: false,
        title: point.name,
        zIndexOffset: point.id === selected ? 1000 : 0,
      }).addTo(layer);
      if (onSelect) marker.on("click", () => onSelect(point.id));
      else {
        const name = document.createElement("span");
        name.textContent = point.name;
        marker.bindPopup(name);
      }
    }
  }, [map, points, selected, onSelect]);

  if (failed) return <p className="text-muted">El mapa no se puede abrir sin conexión.</p>;
  return (
    <div className="relative isolate">
      <div
        ref={box}
        role="region"
        aria-label={label}
        className="h-64 rounded-lg border border-line bg-surface sm:h-96"
      />
      {moved && onSearchHere && map && (
        <button
          type="button"
          className="button absolute top-3 left-1/2 z-[1000] -translate-x-1/2 whitespace-nowrap shadow-lg"
          onClick={() => {
            const { lat, lng } = map.map.getCenter().wrap();
            setMoved(false);
            onSearchHere({ lat, lon: lng });
          }}
        >
          Buscar en esta zona
        </button>
      )}
    </div>
  );
}
