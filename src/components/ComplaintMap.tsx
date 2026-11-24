"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { FeatureCollection, MultiPolygon } from "geojson";
import { CATEGORY_INFO, STATUS_LABEL } from "@/lib/categories";
import type { PublicComplaint } from "@/app/api/public/complaints/route";

type WardProps = { ward_no: number; ward_name: string };
const INDORE: L.LatLngTuple = [22.7196, 75.8577];
const REFRESH_MS = 30_000;
const OPEN = new Set(["open", "in_progress", "needs_confirmation"]);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "—";

export default function ComplaintMap() {
  const mapEl = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const pinLayer = useRef<L.LayerGroup | null>(null);
  const wardLayer = useRef<L.GeoJSON | null>(null);

  const [data, setData] = useState<PublicComplaint[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState<string | null>(null);
  const [dept, setDept] = useState("all");
  const [status, setStatus] = useState("active");
  const [cats, setCats] = useState<Set<string>>(new Set(Object.keys(CATEGORY_INFO)));
  const [panelOpen, setPanelOpen] = useState(true);

  // Map + ward outlines (once)
  useEffect(() => {
    if (!mapEl.current || map.current) return;
    const m = L.map(mapEl.current, { zoomControl: false }).setView(INDORE, 12);
    L.control.zoom({ position: "topright" }).addTo(m);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Wards: OpenCity (CC0)',
    }).addTo(m);
    pinLayer.current = L.layerGroup().addTo(m);
    map.current = m;

    fetch("/api/public/wards")
      .then((r) => r.json())
      .then((fc: FeatureCollection<MultiPolygon, WardProps>) => {
        wardLayer.current = L.geoJSON(fc, {
          style: { color: "#334155", weight: 1, opacity: 0.6, fillOpacity: 0.04 },
          onEachFeature: (f, layer) =>
            layer.bindTooltip(`Ward ${f.properties.ward_no} · ${esc(f.properties.ward_name)}`, { sticky: true }),
        }).addTo(m);
        wardLayer.current.bringToBack();
      })
      .catch(() => setError("Could not load ward boundaries"));

    return () => { m.remove(); map.current = null; };
  }, []);

  // Complaints (poll)
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/public/complaints", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (!alive) return;
          if (d.error) setError(d.error);
          else { setData(d.complaints); setUpdated(d.generated_at); setError(null); }
        })
        .catch(() => alive && setError("Could not load complaints"));
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const departments = useMemo(
    () => [...new Set(data.map((c) => c.department).filter(Boolean) as string[])].sort(),
    [data],
  );

  const visible = useMemo(
    () =>
      data.filter(
        (c) =>
          cats.has(c.category) &&
          (dept === "all" || c.department === dept) &&
          (status === "all" || (status === "active" ? OPEN.has(c.status) : status === "overdue" ? c.overdue : c.status === status)),
      ),
    [data, cats, dept, status],
  );

  const stats = useMemo(() => ({
    total: data.length,
    active: data.filter((c) => OPEN.has(c.status)).length,
    overdue: data.filter((c) => c.overdue).length,
    closed: data.filter((c) => c.status === "closed").length,
    reports: data.reduce((n, c) => n + 1 + c.upvotes, 0),
  }), [data]);

  // Draw pins
  useEffect(() => {
    const layer = pinLayer.current;
    if (!layer) return;
    layer.clearLayers();
    for (const c of visible) {
      const info = CATEGORY_INFO[c.category] ?? { label: c.category, hi: "", color: "#000" };
      L.circleMarker([c.lat, c.lng], {
        radius: Math.min(7 + c.upvotes * 2, 18),
        color: c.overdue ? "#dc2626" : "#ffffff",
        weight: c.overdue ? 3 : 2,
        fillColor: info.color,
        fillOpacity: c.status === "closed" ? 0.35 : 0.9,
      })
        .bindPopup(
          `<div style="min-width:220px;font:13px/1.4 system-ui">
             <div style="font-weight:600">${esc(c.public_id)} · ${esc(info.label)}</div>
             <div style="color:#555">${esc(info.hi)}</div>
             <p style="margin:6px 0">${esc(c.summary_en)}<br><span style="color:#555">${esc(c.summary_hi)}</span></p>
             <div>Ward ${c.ward_no ?? "—"} ${c.ward_name ? "· " + esc(c.ward_name) : ""}</div>
             <div>Dept: ${esc(c.department ?? "—")}</div>
             <div>Status: ${esc(STATUS_LABEL[c.status] ?? c.status)}${c.overdue ? ' <b style="color:#dc2626">· OVERDUE</b>' : ""}</div>
             <div>Reported: ${fmt(c.created_at)}${c.upvotes ? ` · ${c.upvotes + 1} people` : ""}</div>
             <div>Target: ${fmt(c.sla_due_at)}</div>
           </div>`,
        )
        .addTo(layer);
    }
  }, [visible]);

  const toggleCat = (k: string) =>
    setCats((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  return (
    <div className="relative h-dvh w-full bg-neutral-100 text-neutral-900">
      <div ref={mapEl} className="absolute inset-0 z-0" />

      <aside className="absolute left-3 top-3 z-[1000] w-[min(340px,calc(100%-24px))] max-h-[calc(100dvh-24px)] overflow-auto rounded-xl bg-white/95 shadow-lg ring-1 ring-black/5 backdrop-blur">
        <button onClick={() => setPanelOpen((o) => !o)} className="flex w-full items-center justify-between px-4 py-3 text-left">
          <span>
            <span className="block text-base font-semibold">Nagrik AI · Indore</span>
            <span className="block text-xs text-neutral-500">Live civic complaints · 85 IMC wards</span>
          </span>
          <span className="text-neutral-400">{panelOpen ? "▴" : "▾"}</span>
        </button>

        {panelOpen && (
          <div className="space-y-4 px-4 pb-4 text-sm">
            <div className="grid grid-cols-4 gap-2 text-center">
              {[["Active", stats.active], ["Overdue", stats.overdue], ["Closed", stats.closed], ["Reports", stats.reports]].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-neutral-100 py-2">
                  <div className={`text-lg font-semibold tabular-nums ${k === "Overdue" && Number(v) > 0 ? "text-red-600" : ""}`}>{v}</div>
                  <div className="text-[11px] text-neutral-500">{k}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-neutral-500">Department
                <select value={dept} onChange={(e) => setDept(e.target.value)} className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-sm text-neutral-900">
                  <option value="all">All</option>
                  {departments.map((d) => <option key={d}>{d}</option>)}
                </select>
              </label>
              <label className="text-xs text-neutral-500">Status
                <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 w-full rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-sm text-neutral-900">
                  <option value="active">Active</option>
                  <option value="overdue">Overdue</option>
                  <option value="resolved_pending">Fixed, awaiting citizen</option>
                  <option value="flagged">Flagged</option>
                  <option value="closed">Closed</option>
                  <option value="all">All</option>
                </select>
              </label>
            </div>

            <div>
              <div className="mb-1 text-xs text-neutral-500">Categories (tap to hide/show)</div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(CATEGORY_INFO).map(([k, v]) => (
                  <button key={k} onClick={() => toggleCat(k)}
                    className={`flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs ${cats.has(k) ? "border-neutral-300 bg-white" : "border-transparent bg-neutral-100 text-neutral-400 line-through"}`}>
                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: v.color }} />
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-xs text-neutral-500">
              Showing {visible.length} of {stats.total}. Red ring = past target time. Bigger pin = more people reported it.
              {updated && <> Updated {fmt(updated)}.</>}
            </p>
            {error && <p className="rounded-md bg-red-50 px-2 py-1 text-xs text-red-700">{error}</p>}
          </div>
        )}
      </aside>
    </div>
  );
}
