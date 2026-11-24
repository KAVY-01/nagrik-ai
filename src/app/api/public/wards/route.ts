import wards from "../../../../data/wards_indore.geojson.json";

// Static: prerendered at build time. Source + licence in src/data/SOURCES.md (CC0, OpenCity via bharatlas).
export async function GET() {
  return Response.json(wards);
}
