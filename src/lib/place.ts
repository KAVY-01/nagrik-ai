import { findPlace } from "./ward";

// Where a complaint is, and which civic body it belongs to. Plain code + OpenStreetMap lookup, no AI.
// Indore: ward-level (85 IMC wards) and IMC's own department names + 24 h target.
// Anywhere else in India: the city's municipal body from the list below, otherwise "the local municipal body
// for <city>". We don't invent department names or deadlines for other cities.

const UA = { "User-Agent": "nagrik-ai-prototype (civic complaint demo)" };

export type Address = { name: string; area: string; locality: string | null; city: string | null; state: string | null; country: string | null; countryCode: string | null };

type PhotonProps = Record<string, string | undefined>;
export const addressLabel = (p: PhotonProps) => {
  const main = p.name || [p.housenumber, p.street].filter(Boolean).join(" ") || p.district || p.city || "Pinned place";
  const area = [p.name && p.street !== p.name ? p.street : null, p.district || p.locality, p.city, p.state]
    .filter((x, i, a) => x && a.indexOf(x) === i && x !== main).join(", ");
  return { name: main, area };
};

/** Reverse lookup via Photon (komoot, OpenStreetMap data). Only the point is sent. null if the lookup fails. */
export async function reverseGeocode(lat: number, lng: number): Promise<Address | null> {
  try {
    const r = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&limit=1&lang=en`, { headers: UA, signal: AbortSignal.timeout(5000) });
    const d = (await r.json()) as { features?: Array<{ properties: PhotonProps }> };
    const p = d.features?.[0]?.properties;
    if (!p) return null;
    // "county" is a tahsil in India (e.g. "Ranjhi Tahsil"), not a city, so it's never used as one.
    return { ...addressLabel(p), locality: p.district ?? p.locality ?? null, city: p.city ?? null, state: p.state ?? null, country: p.country ?? null, countryCode: p.countrycode?.toUpperCase() ?? null };
  } catch {
    return null;
  }
}

// Municipal bodies of large Indian cities, by the city name OpenStreetMap returns. Names as the bodies use them.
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
  authority: string;            // who the complaint is routed to
  imc: boolean;                 // inside Indore: IMC departments + 24 h target apply
  test: boolean;                // Hyderabad TEST box (not sent anywhere real)
  wardNo: number | null;
  wardName: string | null;      // IMC ward name, or the locality elsewhere
  city: string | null;
  address: string | null;       // human-readable place for the receipt
};

/** Resolve a point to its civic body. null = outside India (we can't route it). */
export async function resolveArea(lat: number, lng: number): Promise<Area | null> {
  const p = findPlace(lat, lng);
  const addr = await reverseGeocode(lat, lng);
  const address = addr ? [addr.name, addr.area].filter(Boolean).join(", ") : null;
  if (p && !p.test) return { authority: "Indore Municipal Corporation (IMC)", imc: true, test: false, wardNo: p.ward_no, wardName: p.ward_name, city: "Indore", address };
  if (p?.test) return { authority: "TEST area (not sent to any authority)", imc: false, test: true, wardNo: null, wardName: p.ward_name, city: "Hyderabad", address };
  // Outside Indore: needs the lookup to know the city. If the lookup is down, accept points inside India's box.
  const inIndiaBox = lat >= 6.5 && lat <= 35.7 && lng >= 68 && lng <= 97.5;
  if (addr ? addr.countryCode !== "IN" : !inIndiaBox) return null;
  const city = addr?.city ?? null;
  const known = city ? CITY_BODIES.find(([re]) => re.test(city.trim()))?.[1] : undefined;
  const placeName = city ?? addr?.locality ?? null;
  return {
    authority: known ?? (placeName ? `Local municipal body for ${placeName}${addr?.state ? `, ${addr.state}` : ""}` : "Local municipal body"),
    imc: false, test: false, wardNo: null, wardName: addr?.locality ?? addr?.name ?? null, city, address,
  };
}
