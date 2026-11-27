"use client";
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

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
    L.control.attribution({ prefix: false }).addAttribution("© OpenStreetMap · Wards: OpenCity (CC0)").addTo(m);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(m);
    fetch("/api/public/wards").then((r) => r.json()).then((fc) =>
      L.geoJSON(fc, { style: { color: "#475569", weight: 1, opacity: 0.5, fillOpacity: 0.03 } }).addTo(m).bringToBack(),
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
      pin.current = L.circleMarker([value.lat, value.lng], { radius: 9, color: "#fff", weight: 3, fillColor: "#dc2626", fillOpacity: 1 }).addTo(m);
      if (!m.getBounds().contains([value.lat, value.lng])) m.setView([value.lat, value.lng], 15);
    }
  }, [value]);

  return <div ref={el} className="h-64 w-full overflow-hidden rounded-xl ring-1 ring-black/10 sm:h-72" />;
}
