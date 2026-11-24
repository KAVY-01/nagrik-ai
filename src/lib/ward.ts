import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import { point } from "@turf/helpers";
import type { Feature, FeatureCollection, MultiPolygon } from "geojson";
import wardsJson from "../data/wards_indore.geojson.json";

// Source: OpenCity / Oorvani Foundation via bharatlas.com/view/wards_indore, CC0-1.0, snapshot 2026-05-26.
// IMC zone is NOT in this dataset. Add it only from a sourced ward→zone list.
type WardProps = { ward_no: number; ward_name: string; ward_lgd_code: number };
const wards = wardsJson as unknown as FeatureCollection<MultiPolygon, WardProps>;

// Bounding box of all 85 wards, for a cheap "is this even in Indore?" check.
const BBOX = { minLng: 75.769, maxLng: 75.987, minLat: 22.625, maxLat: 22.821 };

export type Ward = WardProps;

/** Returns the ward containing (lat, lng), or null if outside IMC limits. Pure code, no AI. */
export function findWard(lat: number, lng: number): Ward | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lng < BBOX.minLng || lng > BBOX.maxLng || lat < BBOX.minLat || lat > BBOX.maxLat) return null;
  const pt = point([lng, lat]); // GeoJSON order is [lng, lat]
  const hit = wards.features.find((f: Feature<MultiPolygon, WardProps>) => booleanPointInPolygon(pt, f));
  return hit ? hit.properties : null;
}

export const WARD_COUNT = wards.features.length;
