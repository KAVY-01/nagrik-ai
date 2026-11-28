"use client";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ATTRIBUTION, TILE_OPTIONS, TILE_URL } from "@/lib/tiles";

const INDORE: L.LatLngTuple = [22.7196, 75.8577];

/** Small Leaflet map: tap to drop the complaint pin. Shows IMC ward outlines for context. */
export default function PinPicker({ value, onChange }: { value: { lat: number; lng: number } | null; onChange: (p: { lat: number; lng: number }) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pin = useRef<L.CircleMarker | null>(null);
  const cb = useRef(onChange);
  useEffect(() => { cb.current = onChange; }, [onChange]);

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { preferCanvas: true, zoomSnap: 0.5, attributionControl: false }).setView(INDORE, 12);
    L.control.attribution({ prefix: false }).addAttribution(ATTRIBUTION).addTo(m);
    L.tileLayer(TILE_URL, TILE_OPTIONS).addTo(m);
    fetch("/api/public/wards").then((r) => r.json()).then((fc) =>
      L.geoJSON(fc, { style: { color: "#18191b", weight: 1, opacity: 0.35, fillOpacity: 0.02, fillColor: "#18191b" } }).addTo(m).bringToBack(),
    ).catch(() => {});
    m.on("click", (e: L.LeafletMouseEvent) => cb.current({ lat: e.latlng.lat, lng: e.latlng.lng }));
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    pin.current?.remove();
    if (value) {
      pin.current = L.circleMarker([value.lat, value.lng], { radius: 10, color: "#ffffff", weight: 3, fillColor: "#c0281b", fillOpacity: 1 }).addTo(m);
      if (!m.getBounds().contains([value.lat, value.lng])) m.setView([value.lat, value.lng], 15);
    }
  }, [value]);

  return <div ref={el} className="h-[min(42dvh,300px)] w-full overflow-hidden rounded-2xl ring-1 ring-forest/10" />;
}
