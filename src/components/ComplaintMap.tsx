"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { ATTRIBUTION, TILE_OPTIONS, TILE_URL } from "@/lib/tiles";
import type { FeatureCollection, MultiPolygon } from "geojson";
import { CATEGORY_INFO, STATUS_LABEL } from "@/lib/categories";
import type { PublicComplaint } from "@/app/api/public/complaints/route";

type WardProps = { ward_no: number; ward_name: string };
const INDORE: L.LatLngTuple = [22.7196, 75.8577];
const REFRESH_MS = 30_000;
const ACTIVE = new Set(["open", "in_progress", "needs_confirmation"]);
const isMobile = () => typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—";
const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

export default function ComplaintMap() {
  const mapEl = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const renderer = useRef<L.Canvas | null>(null);
  const pinLayer = useRef<L.LayerGroup | null>(null);
  const selLayer = useRef<L.LayerGroup | null>(null);
  const meLayer = useRef<L.LayerGroup | null>(null);
  const lastJson = useRef("");
  const deepLinked = useRef(false);
  const pendingFocus = useRef<PublicComplaint | null>(null);

  const [data, setData] = useState<PublicComplaint[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState<string | null>(null);
  const [dept, setDept] = useState("all");
  const [status, setStatus] = useState("active");
  const [cats, setCats] = useState<Set<string>>(new Set(Object.keys(CATEGORY_INFO)));
  const [expanded, setExpanded] = useState(false); // mobile sheet: peek ↔ full
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const selected = useMemo(() => data.find((c) => c.public_id === selectedId) ?? null, [data, selectedId]);

  // ---- Map (once). Canvas renderer = one <canvas> for all pins/wards → smooth pan/zoom on phones.
  useEffect(() => {
    if (!mapEl.current || map.current) return;
    renderer.current = L.canvas({ padding: 0.5, tolerance: 8 }); // tolerance = bigger tap area for fingers
    // Desktop (mouse/trackpad): Google Maps style. Two-finger swipe pans, pinch zooms, mouse wheel zooms a step.
    const desktop = !isMobile() && window.matchMedia("(pointer: fine)").matches;
    const m = L.map(mapEl.current, {
      zoomControl: false,
      attributionControl: false,
      preferCanvas: true,
      renderer: renderer.current,
      zoomSnap: desktop ? 0 : 0.5,
      zoomDelta: desktop ? 1 : 0.5,
      scrollWheelZoom: !desktop,
      wheelPxPerZoomLevel: 90,
      minZoom: 3, // no maxBounds: complaints can come from anywhere in India, and the side panel needs room to the left
    }).setView(INDORE, isMobile() ? 11.5 : 12);
    // Fit the 85 wards into the part of the map the panel doesn't cover (panel left on tablet/laptop, sheet below on phones)
    const IMC_BOUNDS: L.LatLngBoundsExpression = [[22.625, 75.769], [22.821, 75.987]];
    m.fitBounds(IMC_BOUNDS, isMobile()
      ? { paddingTopLeft: [12, 120], paddingBottomRight: [12, Math.round(window.innerHeight * 0.38)] }
      : { paddingTopLeft: [396, 24], paddingBottomRight: [72, 24] });
    if (desktop) {
      const el = mapEl.current;
      let trackpadUntil = 0, pan: [number, number] = [0, 0], zoomBy = 0, at: L.Point | null = null, raf = 0;
      const flush = () => {
        raf = 0;
        if (pan[0] || pan[1]) m.panBy(pan, { animate: false });
        if (zoomBy && at) m.setZoomAround(at, Math.max(m.getMinZoom(), Math.min(m.getMaxZoom(), m.getZoom() + zoomBy)), { animate: false });
        pan = [0, 0]; zoomBy = 0;
      };
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        const px = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1; // lines/pages → pixels
        const dx = e.deltaX * px, dy = e.deltaY * px;
        const now = performance.now();
        at = m.mouseEventToContainerPoint(e as unknown as MouseEvent);
        if (e.ctrlKey) { // trackpad pinch (browsers report it as ctrl + wheel): smooth zoom at the fingers
          zoomBy += -dy * 0.01;
          trackpadUntil = now + 400;
        } else if (now < trackpadUntil || dx !== 0 || !Number.isInteger(dy) || Math.abs(dy) < 40) { // trackpad swipe: pan
          pan = [pan[0] + dx, pan[1] + dy];
          trackpadUntil = now + 400;
        } else { // mouse wheel notch: one zoom step at the cursor
          m.setZoomAround(at, Math.round(m.getZoom()) + (dy > 0 ? -1 : 1));
          return;
        }
        if (!raf) raf = requestAnimationFrame(flush);
      };
      el.addEventListener("wheel", onWheel, { passive: false });
      // Safari reports trackpad pinch as gesture events instead of ctrl + wheel
      type Gesture = Event & { scale: number; clientX: number; clientY: number };
      let startZoom = 0;
      el.addEventListener("gesturestart", (e) => { e.preventDefault(); startZoom = m.getZoom(); });
      el.addEventListener("gesturechange", (e) => {
        e.preventDefault();
        const g = e as Gesture, r = el.getBoundingClientRect();
        m.setZoomAround(L.point(g.clientX - r.left, g.clientY - r.top), Math.max(m.getMinZoom(), Math.min(m.getMaxZoom(), startZoom + Math.log2(g.scale))), { animate: false });
      });
    }
    L.control.attribution({ position: "topright", prefix: false })
      .addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · Wards: OpenCity (CC0)')
      .addTo(m);
    L.tileLayer(TILE_URL, TILE_OPTIONS).addTo(m);
    pinLayer.current = L.layerGroup().addTo(m);
    selLayer.current = L.layerGroup().addTo(m);
    meLayer.current = L.layerGroup().addTo(m);
    m.on("click", () => setSelectedId(null));
    map.current = m;

    fetch("/api/public/wards")
      .then((r) => r.json())
      .then((fc: FeatureCollection<MultiPolygon, WardProps>) => {
        const wl = L.geoJSON(fc, {
          // uses the map's canvas renderer (set via preferCanvas/renderer above)
          style: { color: "#12372a", weight: 1, opacity: 0.35, fillOpacity: 0.02, fillColor: "#12372a" },
          onEachFeature: (f, layer) => {
            if (!isMobile()) layer.bindTooltip(`Ward ${f.properties.ward_no} · ${f.properties.ward_name}`, { sticky: true, direction: "top" });
          },
        }).addTo(m);
        wl.bringToBack();
      })
      .catch(() => setError("Could not load ward boundaries"));

    return () => { m.remove(); map.current = null; };
  }, []);

  // ---- Data: poll, but only re-render when something actually changed
  useEffect(() => {
    let alive = true;
    const load = () => {
      if (document.hidden) return; // don't poll in a background tab
      fetch(`/api/public/complaints${new URLSearchParams(window.location.search).get("test") === "1" ? "?test=1" : ""}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (!alive) return;
          if (d.error) return setError(d.error);
          setError(null);
          setUpdated(d.generated_at);
          const json = JSON.stringify(d.complaints);
          if (json !== lastJson.current) { lastJson.current = json; setData(d.complaints); }
          if (!deepLinked.current) {
            deepLinked.current = true; // /map?focus=NGR-0009 opens that complaint
            const id = new URLSearchParams(window.location.search).get("focus");
            const c = id ? (d.complaints as PublicComplaint[]).find((x) => x.public_id === id) : undefined;
            if (c) { pendingFocus.current = c; setStatus("all"); setSelectedId(c.public_id); }
          }
        })
        .catch(() => alive && setError("Offline: retrying…"));
    };
    load();
    const id = setInterval(load, REFRESH_MS);
    const onVis = () => !document.hidden && load();
    document.addEventListener("visibilitychange", onVis);
    return () => { alive = false; clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  const departments = useMemo(() => [...new Set(data.map((c) => c.department).filter(Boolean) as string[])].sort(), [data]);

  const visible = useMemo(
    () => data.filter((c) =>
      cats.has(c.category) &&
      (dept === "all" || c.department === dept) &&
      (status === "all" || (status === "active" ? ACTIVE.has(c.status) : status === "overdue" ? c.overdue : c.status === status))),
    [data, cats, dept, status],
  );

  const stats = useMemo(() => ({
    active: data.filter((c) => ACTIVE.has(c.status)).length,
    overdue: data.filter((c) => c.overdue).length,
    closed: data.filter((c) => c.status === "closed").length,
    reports: data.reduce((n, c) => n + 1 + c.upvotes, 0),
  }), [data]);

  const focus = useCallback((c: PublicComplaint) => {
    const m = map.current;
    if (!m) return;
    const z = Math.max(m.getZoom(), 15);
    // On phones the sheet covers the bottom: shift the pin into the visible top half.
    const offsetY = isMobile() ? window.innerHeight * 0.22 : 0;
    const pt = m.project([c.lat, c.lng], z).add([isMobile() ? 0 : -180, offsetY]);
    m.flyTo(m.unproject(pt, z), z, { duration: 0.6 });
  }, []);

  // ---- Pins
  useEffect(() => {
    const layer = pinLayer.current;
    if (!layer) return;
    layer.clearLayers();
    for (const c of visible) {
      const color = CATEGORY_INFO[c.category]?.color ?? "#111";
      L.circleMarker([c.lat, c.lng], {
        renderer: renderer.current!,
        radius: Math.min(8 + c.upvotes * 2, 18),
        color: c.overdue ? "#c0281b" : "#ffffff",
        weight: c.overdue ? 3 : 2,
        fillColor: color,
        fillOpacity: c.status === "closed" ? 0.35 : 0.95,
        bubblingMouseEvents: false,
      })
        .on("click", () => { setSelectedId(c.public_id); setExpanded(false); focus(c); })
        .addTo(layer);
    }
    if (pendingFocus.current) { const c = pendingFocus.current; pendingFocus.current = null; setTimeout(() => focus(c), 250); }
  }, [visible, focus]);

  // ---- Selected ring
  useEffect(() => {
    const layer = selLayer.current;
    if (!layer) return;
    layer.clearLayers();
    if (selected) L.circleMarker([selected.lat, selected.lng], {
      renderer: renderer.current!, radius: 22, color: "#12372a", weight: 2.5, fill: false, interactive: false,
    }).addTo(layer);
  }, [selected]);

  // Zoom between Indore (our first city, ward-level) and every complaint in India.
  const [india, setIndia] = useState(false);
  const toggleIndia = () => {
    const m = map.current;
    if (!m) return;
    const pad = isMobile() ? { paddingTopLeft: [24, 120] as L.PointTuple, paddingBottomRight: [24, Math.round(window.innerHeight * 0.38)] as L.PointTuple }
      : { paddingTopLeft: [396, 40] as L.PointTuple, paddingBottomRight: [72, 40] as L.PointTuple };
    if (india) m.flyToBounds([[22.625, 75.769], [22.821, 75.987]], { ...pad, duration: 0.8 });
    else {
      const pts = (data ?? []).map((c) => [c.lat, c.lng] as L.LatLngTuple);
      const b = L.latLngBounds([[8, 68.5], [35.5, 97.3], ...pts]);
      m.flyToBounds(b, { ...pad, duration: 0.8 });
    }
    setIndia(!india);
  };

  const locate = () => {
    if (!navigator.geolocation) return setError("Location not available on this device");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false);
        const ll: L.LatLngTuple = [p.coords.latitude, p.coords.longitude];
        meLayer.current?.clearLayers();
        L.circle(ll, { radius: p.coords.accuracy, color: "#12372a", weight: 0, fillOpacity: 0.12, interactive: false, renderer: renderer.current! }).addTo(meLayer.current!);
        L.circleMarker(ll, { radius: 7, color: "#fff", weight: 3, fillColor: "#12372a", fillOpacity: 1, interactive: false, renderer: renderer.current! }).addTo(meLayer.current!);
        map.current?.flyTo(ll, 15, { duration: 0.6 });
      },
      () => { setLocating(false); setError("Couldn't get your location. Allow location access and try again."); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const toggleCat = (k: string) => setCats((s) => {
    // First tap on a chip while all are on = show ONLY that category (like Google Maps chips).
    if (s.size === Object.keys(CATEGORY_INFO).length) return new Set([k]);
    const n = new Set(s);
    if (n.has(k)) n.delete(k); else n.add(k);
    return n.size === 0 ? new Set(Object.keys(CATEGORY_INFO)) : n;
  });
  const allCats = cats.size === Object.keys(CATEGORY_INFO).length;

  // Swipe on the sheet handle (mobile)
  const dragY = useRef<number | null>(null);
  const onDown = (e: React.PointerEvent) => { dragY.current = e.clientY; };
  const onUp = (e: React.PointerEvent) => {
    if (dragY.current === null) return;
    const dy = e.clientY - dragY.current;
    dragY.current = null;
    if (dy < -30) setExpanded(true);
    else if (dy > 30) { if (expanded) setExpanded(false); else setSelectedId(null); }
    else setExpanded((x) => !x);
  };

  const sel = selected && CATEGORY_INFO[selected.category];

  return (
    <div className="fixed inset-0 overflow-hidden bg-sand-light font-sans text-ink [-webkit-tap-highlight-color:transparent]">
      <div ref={mapEl} className="absolute inset-0 z-0" />

      {/* ---------- Top bar (mobile): title + category chips, like Google Maps ---------- */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1000] pt-[max(env(safe-area-inset-top),10px)] sm:hidden">
        <div className="pointer-events-auto mx-3 flex items-center gap-2 rounded-full bg-ivory px-4 py-2.5 shadow-md ring-1 ring-forest/10">
          <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-marigold opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-marigold" /></span>
          <Link href="/" className="font-display text-[19px] leading-none text-forest">Nagrik AI</Link>
          <span className="text-sm text-muted">· Indore live</span>
          <span className="ml-auto text-sm tabular-nums text-muted">{stats.active} active</span>
        </div>
        <Chips cats={cats} allCats={allCats} toggle={toggleCat} reset={() => setCats(new Set(Object.keys(CATEGORY_INFO)))} className="pointer-events-auto mt-2 px-3" />
      </div>

      {/* ---------- Panel: bottom sheet on phones, floating card on desktop ---------- */}
      <section
        className={`absolute inset-x-0 bottom-0 z-[1000] flex flex-col rounded-t-2xl bg-ivory shadow-[0_-4px_24px_rgba(0,0,0,0.15)] transition-[max-height] duration-300 ease-out
          ${expanded ? "max-h-[75dvh]" : "max-h-[45dvh]"}
          sm:inset-x-auto sm:bottom-auto sm:left-3 sm:top-3 sm:max-h-[calc(100dvh-24px)] sm:w-[360px] sm:rounded-xl sm:shadow-lg sm:ring-1 sm:ring-forest/10`}
      >
        <button onClick={toggleIndia} aria-label={india ? "Zoom to Indore" : "Show all of India"}
          className="fixed bottom-6 right-[76px] z-[1001] flex h-12 items-center rounded-full bg-ivory px-4 text-[14px] font-medium shadow-md ring-1 ring-forest/10 active:scale-95 max-sm:absolute max-sm:-top-16 max-sm:bottom-auto max-sm:right-[68px]">
          {india ? "Indore" : "All India"}
        </button>
        {/* Locate-me FAB rides on top of the sheet on phones; bottom-right on desktop */}
        <button onClick={locate} aria-label="Show my location"
          className="fixed bottom-6 right-4 z-[1001] grid h-12 w-12 place-items-center rounded-full bg-ivory shadow-md ring-1 ring-forest/10 active:scale-95 max-sm:absolute max-sm:-top-16 max-sm:bottom-auto max-sm:right-3">
          <svg viewBox="0 0 24 24" className={`h-6 w-6 ${locating ? "animate-pulse text-forest" : "text-ink"}`} fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
        </button>

        <div onPointerDown={onDown} onPointerUp={onUp} className="flex cursor-grab touch-none justify-center pb-1 pt-2.5 sm:hidden" role="button" aria-label={expanded ? "Collapse panel" : "Expand panel"}>
          <span className="h-1.5 w-10 rounded-full bg-sand" />
        </div>

        <div className="overflow-y-auto overscroll-contain px-4 pb-[max(env(safe-area-inset-bottom),16px)] sm:pt-4">
          {selected && sel ? (
            /* ---------- Place card (selected complaint) ---------- */
            <div>
              <div className="flex items-start gap-3">
                <span className="mt-1 h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white" style={{ background: sel.color, boxShadow: `0 0 0 1px ${sel.color}` }} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold leading-tight">{sel.label}</h2>
                  <p className="text-sm text-muted">{sel.hi} · {selected.public_id}</p>
                </div>
                <button onClick={() => setSelectedId(null)} aria-label="Close" className="-mr-2 -mt-1 grid h-10 w-10 place-items-center rounded-full text-xl text-muted active:bg-sand-light">×</button>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                <Badge tone={selected.overdue ? "red" : selected.status === "closed" ? "green" : "neutral"}>
                  {selected.overdue ? "Overdue" : STATUS_LABEL[selected.status] ?? selected.status}
                </Badge>
                {selected.urgent && <Badge tone="red">🚨 Urgent</Badge>}
                <Badge tone={selected.severity === "high" ? "red" : selected.severity === "medium" ? "amber" : "neutral"}>{selected.severity} severity</Badge>
                {selected.upvotes > 0 && <Badge tone="blue">{selected.upvotes + 1} people reported</Badge>}
              </div>

              {(selected.has_photo || selected.has_after) && (
                <div className={`mt-3 grid gap-2 ${selected.has_photo && selected.has_after ? "grid-cols-2" : "grid-cols-1"}`}>
                  {selected.has_photo && (
                    <figure className="overflow-hidden rounded-xl bg-sand-light">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/public/complaints/${selected.public_id}/photo`} alt={`Reported: ${selected.summary_en}`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                      <figcaption className="px-2 py-1 text-[11px] text-muted">Reported · faces and plates blurred</figcaption>
                    </figure>
                  )}
                  {selected.has_after && (
                    <figure className="overflow-hidden rounded-xl bg-sand-light">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/public/complaints/${selected.public_id}/photo?kind=after`} alt="Officer's fix photo" loading="lazy" className="aspect-[4/3] w-full object-cover" />
                      <figcaption className="px-2 py-1 text-[11px] text-muted">After fix</figcaption>
                    </figure>
                  )}
                </div>
              )}

              <p className="mt-3 text-[15px] leading-snug">{selected.summary_en}</p>
              <p className="mt-1 text-[15px] leading-snug text-muted">{selected.summary_hi}</p>

              <dl className="mt-4 divide-y divide-forest/10 text-sm">
                <Row k={selected.ward_no ? "Ward" : "Area"}>{selected.is_test ? <b className="text-alert">{selected.ward_name}</b> : selected.ward_no ? `${selected.ward_no} · ${selected.ward_name}` : selected.ward_name ?? "—"}</Row>
                {selected.authority && !selected.is_test && <Row k="Routed to">{selected.authority}</Row>}
                <Row k="Department">{selected.department ?? "—"}</Row>
                <Row k="Reported">{ago(selected.created_at)} · {fmt(selected.created_at)}</Row>
                <Row k="Fix by"><span className={selected.overdue ? "font-medium text-alert" : ""}>{fmt(selected.sla_due_at)}</span></Row>
              </dl>

              <a href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`} target="_blank" rel="noopener noreferrer"
                className="mt-4 flex h-11 items-center justify-center rounded-full bg-forest text-sm font-medium text-white active:bg-forest-soft">
                Directions
              </a>
            </div>
          ) : (
            /* ---------- Overview ---------- */
            <div className="space-y-4">
              <div className="hidden sm:block">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-marigold" />
                  <h1 className="font-display text-2xl leading-none text-forest"><Link href="/">Nagrik AI</Link> <span className="font-sans text-sm text-muted">· Indore</span></h1>
                </div>
                <p className="text-xs text-muted">Every complaint filed with Nagrik AI, live. Tap a pin to see one.</p>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                {([["Open", stats.active, ""], ["Overdue", stats.overdue, stats.overdue ? "text-alert" : ""], ["Fixed", stats.closed, ""], ["All", stats.reports, ""]] as const).map(([k, v, cls]) => (
                  <button key={k} onClick={() => setStatus(k === "Open" ? "active" : k === "Overdue" ? "overdue" : k === "Fixed" ? "closed" : "all")}
                    className={`rounded-xl py-2 active:scale-95 ${(k === "Open" ? status === "active" : k === "Fixed" ? status === "closed" : k === "All" ? status === "all" : status === "overdue") ? "bg-forest text-sand-light" : "bg-sand-light"}`}>
                    <div className={`text-xl font-semibold tabular-nums ${(k === "Open" ? status === "active" : k === "Fixed" ? status === "closed" : k === "All" ? status === "all" : status === "overdue") ? "" : cls}`}>{v}</div>
                    <div className="text-[11px] opacity-70">{k}</div>
                  </button>
                ))}
              </div>

              <Chips cats={cats} allCats={allCats} toggle={toggleCat} reset={() => setCats(new Set(Object.keys(CATEGORY_INFO)))} className="hidden sm:block" wrap />

              <div className={`${expanded ? "block" : "hidden"} space-y-3 sm:block`}>
                <label className="block text-xs font-medium text-muted">Department
                  <select value={dept} onChange={(e) => setDept(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-forest/15 bg-ivory px-3 text-[15px] text-ink">
                    <option value="all">All departments</option>
                    {departments.map((d) => <option key={d}>{d}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-medium text-muted">Status
                  <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-forest/15 bg-ivory px-3 text-[15px] text-ink">
                    <option value="active">Open</option>
                    <option value="overdue">Overdue</option>
                    <option value="resolved_pending">Fixed, waiting for the citizen&apos;s yes</option>
                    <option value="flagged">Fake fix caught</option>
                    <option value="closed">Fixed and confirmed</option>
                    <option value="all">All</option>
                  </select>
                </label>

                <ul className="divide-y divide-forest/10">
                  {visible.slice(0, 30).map((c) => (
                    <li key={c.public_id}>
                      <button onClick={() => { setSelectedId(c.public_id); setExpanded(false); focus(c); }} className="flex w-full items-center gap-3 py-2.5 text-left active:bg-sand-light">
                        <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: CATEGORY_INFO[c.category]?.color }} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{c.summary_en}</span>
                          <span className="block text-xs text-muted">Ward {c.ward_no ?? "—"} · {ago(c.created_at)}{c.overdue ? " · " : ""}{c.overdue && <b className="text-alert">overdue</b>}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                  {visible.length === 0 && <li className="py-4 text-center text-sm text-muted">No complaints match these filters.</li>}
                </ul>
              </div>

              <button onClick={() => setExpanded((x) => !x)} className="flex h-11 w-full items-center justify-center rounded-full border border-forest/15 text-sm font-medium active:bg-sand-light sm:hidden">
                {expanded ? "Show less" : `Filters & list (${visible.length})`}
              </button>

              <p className="text-xs text-muted">
                Tap a pin for details · red ring = past its deadline · bigger pin = more people reported it{updated && <> · updated {ago(updated)}</>}
              </p>
            </div>
          )}
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
        </div>
      </section>

      {/* Desktop zoom buttons */}
      <div className="absolute bottom-24 right-4 z-[1000] hidden flex-col overflow-hidden rounded-xl bg-ivory shadow-md ring-1 ring-forest/10 sm:flex">
        <button onClick={() => map.current?.zoomIn()} aria-label="Zoom in" className="h-10 w-10 text-xl active:bg-sand-light">+</button>
        <span className="h-px bg-sand-light" />
        <button onClick={() => map.current?.zoomOut()} aria-label="Zoom out" className="h-10 w-10 text-xl active:bg-sand-light">−</button>
      </div>
    </div>
  );
}

function Chips({ cats, allCats, toggle, reset, className = "", wrap = false }: {
  cats: Set<string>; allCats: boolean; toggle: (k: string) => void; reset: () => void; className?: string; wrap?: boolean;
}) {
  return (
    <div className={className}>
      <div className={`flex gap-2 ${wrap ? "flex-wrap" : "overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"}`}>
        {!allCats && (
          <button onClick={reset} className="h-9 shrink-0 rounded-full bg-neutral-900 px-3.5 text-sm font-medium text-white shadow-sm">All</button>
        )}
        {Object.entries(CATEGORY_INFO).map(([k, v]) => {
          const on = cats.has(k) && !allCats;
          return (
            <button key={k} onClick={() => toggle(k)}
              className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm shadow-sm ring-1 transition-colors ${on ? "bg-forest text-sand-light ring-forest" : "bg-ivory text-ink ring-forest/15"} ${!allCats && !cats.has(k) ? "opacity-60" : ""}`}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: v.color }} />
              {v.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Badge({ tone, children }: { tone: "red" | "green" | "amber" | "blue" | "neutral"; children: React.ReactNode }) {
  const t = { red: "bg-red-50 text-red-700", green: "bg-emerald-50 text-emerald-700", amber: "bg-amber-50 text-amber-800", blue: "bg-blue-50 text-blue-700", neutral: "bg-sand-light text-ink" }[tone];
  return <span className={`rounded-full px-2.5 py-1 font-medium first-letter:uppercase ${t}`}>{children}</span>;
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-2">
      <dt className="w-24 shrink-0 text-muted">{k}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}
