import { addressLabel as label, reverseGeocode } from "@/lib/place";

// Address search and reverse lookup for the location picker, anywhere in India.
// Results lean towards the person's own area when the browser sends bias=lat,lng (their picked point or their
// location, if they already allowed it); with no hint the search is neutral across India (no Indore pull).
// Sources: Photon (OpenStreetMap, komoot), plus Nominatim (OpenStreetMap) when Photon finds little, which helps
// with apartment and building names. Only the typed text or the picked point is sent; nothing about the user.
const INDIA_BBOX = "68.1,6.5,97.4,35.7";
const UA = { "User-Agent": "nagrik-ai-prototype (civic complaint demo)" };

type PhotonFeature = { properties: Record<string, string | undefined>; geometry: { coordinates: [number, number] } };
type Hit = { name: string; area: string; lat: number; lng: number };

const near = (a: Hit, b: Hit) => Math.abs(a.lat - b.lat) < 0.0015 && Math.abs(a.lng - b.lng) < 0.0015; // ~150 m

async function photon(q: string, bias: string): Promise<Hit[]> {
  const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&lang=en&bbox=${INDIA_BBOX}${bias}`, { headers: UA, signal: AbortSignal.timeout(9000) });
  const d = await r.json();
  return (d.features as PhotonFeature[] ?? []).map((f) => ({ ...label(f.properties), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }));
}

async function nominatimSearch(q: string, bLat?: number, bLng?: number): Promise<Hit[]> {
  // A soft box around the person (±1.5°) helps "Sai Residency"-style names; bounded=0 still allows the rest of India.
  const vb = bLat && bLng ? `&viewbox=${bLng - 1.5},${bLat + 1.5},${bLng + 1.5},${bLat - 1.5}` : "";
  const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&countrycodes=in&limit=6&addressdetails=1&accept-language=en${vb}`,
    { headers: UA, signal: AbortSignal.timeout(6000) });
  if (!r.ok) return [];
  const d = (await r.json()) as Array<{ lat: string; lon: string; name?: string; display_name: string; address?: Record<string, string> }>;
  return d.map((x) => {
    const a = x.address ?? {};
    const name = x.name || x.display_name.split(",")[0];
    const area = [a.road, a.suburb || a.neighbourhood, a.city || a.town || a.village || a.county, a.state]
      .filter((v, i, arr) => v && arr.indexOf(v) === i && v !== name).join(", ");
    return { name, area, lat: Number(x.lat), lng: Number(x.lon) };
  });
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") ?? "").trim().slice(0, 120);
  const lat = Number(u.searchParams.get("lat")), lng = Number(u.searchParams.get("lng"));
  const [bLat, bLng] = (u.searchParams.get("bias") ?? "").split(",").map(Number);
  const hasBias = Number.isFinite(bLat) && Number.isFinite(bLng) && !!bLat && !!bLng;
  const bias = hasBias ? `&lat=${bLat}&lon=${bLng}&location_bias_scale=0.3&zoom=11` : "";
  try {
    if (q.length >= 2) {
      let results = await photon(q, bias).catch(() => [] as Hit[]);
      if (results.length < 3) {
        const more = await nominatimSearch(q, hasBias ? bLat : undefined, hasBias ? bLng : undefined).catch(() => [] as Hit[]);
        results = [...results, ...more.filter((m) => !results.some((r) => near(r, m)))];
      }
      return Response.json({ results: results.slice(0, 8) }, { headers: { "Cache-Control": "public, max-age=3600" } });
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
