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

// ---------------------------------------------------------------------------------------------
// TEST AREA (clearly labelled, not IMC). The team is in Hyderabad, so a real before → after fix
// can only be filmed there. Complaints inside this box are filed as is_test = true: never routed
// to IMC, shown with a TEST label, and left out of public counts. Switch off with TEST_AREA=off.
const TEST_BOX = { name: "TEST · Hyderabad (not IMC)", minLng: 78.2, maxLng: 78.75, minLat: 17.2, maxLat: 17.65 };

export type Place = { ward_no: number | null; ward_name: string; test: boolean };

/** IMC ward if inside Indore; the labelled test area if inside it; otherwise null. */
export function findPlace(lat: number, lng: number): Place | null {
  const w = findWard(lat, lng);
  if (w) return { ward_no: w.ward_no, ward_name: w.ward_name, test: false };
  if (process.env.TEST_AREA === "off" || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lng >= TEST_BOX.minLng && lng <= TEST_BOX.maxLng && lat >= TEST_BOX.minLat && lat <= TEST_BOX.maxLat)
    return { ward_no: null, ward_name: TEST_BOX.name, test: true };
  return null;
}
export const TEST_AREA_NAME = TEST_BOX.name;
