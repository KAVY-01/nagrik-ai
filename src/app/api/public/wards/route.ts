import wards from "../../../../data/wards_indore.geojson.json";

// Static: prerendered at build time. Source + licence in src/data/SOURCES.md (CC0, OpenCity via bharatlas).
export async function GET() {
  // Ward lines never change: let browsers and the CDN keep them for a day.
  return Response.json(wards, { headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800" } });
}
