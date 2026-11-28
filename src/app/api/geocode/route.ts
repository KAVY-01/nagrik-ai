import { addressLabel as label, reverseGeocode } from "@/lib/place";

// Address search and reverse lookup for the location picker, anywhere in India (results lean towards
// Indore, or towards the caller's own point when the browser sends bias=lat,lng).
// Uses Photon (OpenStreetMap data, komoot). Only the typed text or the picked point is sent; nothing about the user.
const INDIA_BBOX = "68.1,6.5,97.4,35.7";
const UA = { "User-Agent": "nagrik-ai-prototype (civic complaint demo)" };

type PhotonFeature = { properties: Record<string, string | undefined>; geometry: { coordinates: [number, number] } };

export async function GET(req: Request) {
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") ?? "").trim().slice(0, 120);
  const lat = Number(u.searchParams.get("lat")), lng = Number(u.searchParams.get("lng"));
  const [bLat, bLng] = (u.searchParams.get("bias") ?? "").split(",").map(Number);
  const bias = Number.isFinite(bLat) && Number.isFinite(bLng) && bLat && bLng ? `&lat=${bLat}&lon=${bLng}` : "&lat=22.7196&lon=75.8577";
  try {
    if (q.length >= 2) {
      const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lang=en&bbox=${INDIA_BBOX}${bias}`, { headers: UA, signal: AbortSignal.timeout(6000) });
      const d = await r.json();
      const results = (d.features as PhotonFeature[] ?? []).map((f) => ({ ...label(f.properties), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }));
      return Response.json({ results }, { headers: { "Cache-Control": "public, max-age=3600" } });
    }
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const a = await reverseGeocode(lat, lng);
      return Response.json({ result: a ? { name: a.name, area: a.area, lat, lng } : null });
    }
    return Response.json({ results: [] });
  } catch {
    return Response.json({ results: [], result: null, error: "Address lookup is unavailable right now" }, { status: 200 });
  }
}
