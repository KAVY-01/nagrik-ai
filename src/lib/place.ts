import { findPlace } from "./ward";
import { channelsFor, type Channel } from "../data/authorities";

// Where a complaint is, and which civic body looks after that spot. Plain code + OpenStreetMap, no AI.
//  - Indore: ward-level (85 IMC wards), IMC's own department names and IMC's published 24 h target.
//  - Cities:  the city's municipal corporation (named for big cities, else "Municipal body of <city>").
//  - Towns:   the town's municipal council / nagar panchayat.
//  - Villages, outskirts, hills, deserts: the gram panchayat, with block/tahsil and district.
//  Every place also gets its District Collector's office as the escalation step.
// We name offices, not people: there is no public, verified list of officials' numbers for every street.
// Verified contacts go in src/data/authorities.ts with a source.

const UA = { "User-Agent": "nagrik-ai-prototype (civic complaint demo)" };

export type Level = "imc" | "test" | "city" | "town" | "rural";
export type Address = {
  name: string; area: string; locality: string | null; city: string | null; town: string | null; village: string | null;
  block: string | null; district: string | null; state: string | null; countryCode: string | null;
};

type Props = Record<string, string | undefined>;
/** Photon (search results) → short name + area line. */
export const addressLabel = (p: Props) => {
  const main = p.name || [p.housenumber, p.street].filter(Boolean).join(" ") || p.district || p.city || "Pinned place";
  const area = [p.name && p.street !== p.name ? p.street : null, p.district || p.locality, p.city || p.county, p.state]
    .filter((x, i, a) => x && a.indexOf(x) === i && x !== main).join(", ");
  return { name: main, area };
};

const uniq = (xs: Array<string | null | undefined>) => xs.filter((x, i, a): x is string => !!x && a.indexOf(x) === i);

/** Nominatim (OpenStreetMap) tells city / town / village apart and gives the district. Only the point is sent. */
async function nominatim(lat: number, lng: number): Promise<Address | null> {
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`,
    { headers: UA, signal: AbortSignal.timeout(5000) });
  if (!r.ok) return null;
  const d = (await r.json()) as { name?: string; address?: Props };
  const a = d.address;
  if (!a) return null;
  const village = a.village ?? a.hamlet ?? a.isolated_dwelling ?? null;
  const locality = a.suburb ?? a.neighbourhood ?? a.quarter ?? a.city_district ?? village ?? null;
  const name = d.name || a.road || locality || a.town || a.city || "Pinned place";
  return {
    name, area: uniq([a.road !== name ? a.road : null, locality, village, a.town, a.city, a.state_district, a.state]).filter((x) => x !== name).join(", "),
    locality, city: a.city ?? null, town: a.town ?? null, village, block: a.county ?? null,
    district: a.state_district ?? null, state: a.state ?? null, countryCode: a.country_code?.toUpperCase() ?? null,
  };
}

/** Fallback: Photon (komoot). Less detail (no village/town split), but keeps working if Nominatim is down. */
async function photon(lat: number, lng: number): Promise<Address | null> {
  const r = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&limit=1&lang=en`, { headers: UA, signal: AbortSignal.timeout(5000) });
  const d = (await r.json()) as { features?: Array<{ properties: Props }> };
  const p = d.features?.[0]?.properties;
  if (!p) return null;
  return { ...addressLabel(p), locality: p.district ?? p.locality ?? null, city: p.city ?? null, town: null, village: null,
    block: p.county ?? null, district: null, state: p.state ?? null, countryCode: p.countrycode?.toUpperCase() ?? null };
}

export async function reverseGeocode(lat: number, lng: number): Promise<Address | null> {
  for (const f of [nominatim, photon]) {
    try { const a = await f(lat, lng); if (a) return a; } catch { /* try the next one */ }
  }
  return null;
}

// Municipal corporations of large cities, by the city name OpenStreetMap returns. Names as the bodies use them.
const CITY_BODIES: Array<[RegExp, string]> = [
  [/^(mumbai|greater mumbai)$/i, "Brihanmumbai Municipal Corporation (BMC)"],
  [/^delhi$/i, "Municipal Corporation of Delhi (MCD)"], // "New Delhi" is partly NDMC, so it gets the generic line
  [/^chennai$/i, "Greater Chennai Corporation"],
  [/^kolkata$/i, "Kolkata Municipal Corporation"],
  [/^hyderabad$/i, "Greater Hyderabad Municipal Corporation (GHMC)"],
  [/^pune$/i, "Pune Municipal Corporation"],
  [/^ahmedabad$/i, "Ahmedabad Municipal Corporation"],
  [/^surat$/i, "Surat Municipal Corporation"],
  [/^bhopal$/i, "Bhopal Municipal Corporation"],
  [/^lucknow$/i, "Lucknow Municipal Corporation"],
  [/^nagpur$/i, "Nagpur Municipal Corporation"],
];

export type Area = {
  level: Level;
  authority: string;            // the body that looks after this spot
  escalation: string | null;    // who to go to if it isn't fixed in time
  imc: boolean;                 // inside Indore: IMC departments + 24 h target apply
  test: boolean;                // Hyderabad TEST box (not sent anywhere real)
  wardNo: number | null;
  wardName: string | null;      // IMC ward name, or the locality / village elsewhere
  city: string | null;
  district: string | null;
  state: string | null;
  address: string | null;       // human-readable place for the receipt
  channels: Channel[];          // real, sourced ways to reach the body (see src/data/authorities.ts)
};

const strip = (s: string | null) => s?.replace(/\s+(tahsil|tehsil|taluka|taluk|mandal|block)$/i, "") ?? null;

/** Resolve a point to its civic body. null = outside India (we can't route it). */
export async function resolveArea(lat: number, lng: number): Promise<Area | null> {
  const p = findPlace(lat, lng);
  const addr = await reverseGeocode(lat, lng);
  const address = addr ? uniq([addr.name, addr.area]).join(", ") : null;
  const district = addr?.district ?? null, state = addr?.state ?? null;
  const escalation = district ? `District Collector, ${district}${state ? ` (${state})` : ""}` : null;
  const base = { district, state, address, wardNo: null as number | null };

  if (p && !p.test) {
    return { ...base, level: "imc", authority: "Indore Municipal Corporation (IMC)", escalation: "Commissioner, Indore Municipal Corporation",
      imc: true, test: false, wardNo: p.ward_no, wardName: p.ward_name, city: "Indore", state: "Madhya Pradesh",
      channels: channelsFor({ level: "imc", city: "Indore", state: "Madhya Pradesh" }) };
  }
  if (p?.test) {
    return { ...base, level: "test", authority: "TEST area (not sent to any authority)", escalation: null, imc: false, test: true,
      wardName: p.ward_name, city: "Hyderabad", channels: [] };
  }
  // Outside Indore: needs the lookup. If it is down, accept points inside India's box with a generic body.
  const inIndiaBox = lat >= 6.5 && lat <= 35.7 && lng >= 68 && lng <= 97.5;
  if (addr ? addr.countryCode !== "IN" : !inIndiaBox) return null;

  const level: Level = addr?.city ? "city" : addr?.town ? "town" : "rural";
  let authority: string;
  if (level === "city") {
    authority = CITY_BODIES.find(([re]) => re.test(addr!.city!.trim()))?.[1] ?? `Municipal Corporation / Municipal body of ${addr!.city}`;
  } else if (level === "town") {
    authority = `Municipal Council / Nagar Panchayat of ${addr!.town}`;
  } else {
    const where = addr?.village ?? addr?.locality;
    const block = strip(addr?.block ?? null);
    authority = where
      ? `Gram Panchayat of ${where}${block ? ` (block/tahsil ${block})` : ""}`
      : block ? `Gram Panchayat (block/tahsil ${block})` : "Local Gram Panchayat";
  }
  return {
    ...base, level, authority, escalation, imc: false, test: false,
    wardName: addr?.locality ?? addr?.village ?? addr?.name ?? null, city: addr?.city ?? addr?.town ?? null,
    channels: channelsFor({ level, city: addr?.city ?? addr?.town ?? null, state }),
  };
}
