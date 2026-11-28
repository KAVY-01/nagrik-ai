// Address search and reverse lookup for the location picker, limited to Indore (IMC bounding box).
// Uses Photon (OpenStreetMap data, komoot). Only the typed text or the picked point is sent; nothing about the user.
const BBOX = "75.769,22.625,75.987,22.821";
const UA = { "User-Agent": "nagrik-ai-prototype (civic complaint demo)" };

type PhotonFeature = { properties: Record<string, string | undefined>; geometry: { coordinates: [number, number] } };
const label = (p: Record<string, string | undefined>) => {
  const main = p.name || [p.housenumber, p.street].filter(Boolean).join(" ") || p.district || "Pinned place";
  const area = [p.name && p.street !== p.name ? p.street : null, p.district || p.locality, p.city].filter((x, i, a) => x && a.indexOf(x) === i && x !== main).join(", ");
  return { name: main, area };
};

export async function GET(req: Request) {
  const u = new URL(req.url);
  const q = (u.searchParams.get("q") ?? "").trim().slice(0, 120);
  const lat = Number(u.searchParams.get("lat")), lng = Number(u.searchParams.get("lng"));
  try {
    if (q.length >= 2) {
      const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lang=en&bbox=${BBOX}&lat=22.7196&lon=75.8577`, { headers: UA, signal: AbortSignal.timeout(6000) });
      const d = await r.json();
      const results = (d.features as PhotonFeature[] ?? []).map((f) => ({ ...label(f.properties), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] }));
      return Response.json({ results }, { headers: { "Cache-Control": "public, max-age=3600" } });
    }
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      const r = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&limit=1&lang=en`, { headers: UA, signal: AbortSignal.timeout(6000) });
      const d = await r.json();
      const f = (d.features as PhotonFeature[] ?? [])[0];
      return Response.json({ result: f ? { ...label(f.properties), lat, lng } : null });
    }
    return Response.json({ results: [] });
  } catch {
    return Response.json({ results: [], result: null, error: "Address lookup is unavailable right now" }, { status: 200 });
  }
}
