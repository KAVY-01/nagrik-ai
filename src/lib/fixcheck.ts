import { GoogleGenAI } from "@google/genai";
import exifr from "exifr";
import { z } from "zod";
import type { MediaPart } from "./triage";

// Automatic check of an officer's "after" photo. Three independent tests, all must pass:
//  1. PLACE  the photo was taken within 50 m of the complaint (photo GPS, else the officer's device GPS)
//  2. TIME   the photo was taken after the complaint was filed (photo time, else upload time)
//  3. AI     same place as the citizen's photo AND the problem is visibly fixed
//  4. REUSE  the photo isn't one already uploaded for this or another complaint (fingerprint match, in fixloop.ts)
// Any fail → "flagged" for a supervisor; never auto-closed. The citizen still has the final say.
// Indore 311 already asks officers for a "resolved" photo; reviews say complaints get marked resolved
// without the work being done. This check is what's new.

export const MAX_DISTANCE_M = 50;

export type FixCheck = {
  ok: boolean;
  place: { ok: boolean; meters: number | null; source: "photo_gps" | "photo_gps_browser" | "device_gps" | "none" };
  time: { ok: boolean; takenAt: string | null; source: "photo_exif" | "photo_exif_browser" | "upload_time" };
  ai: { ok: boolean; samePlace: boolean | null; fixed: boolean; confidence: number; reason: string; model: string | null };
  /** Same photo already used before (any complaint)? Older checks don't have this. */
  reuse?: { ok: boolean; matchId: string | null; matchKind: string | null; bitsDifferent: number | null };
  reasons: string[];
  checkedAt: string;
};

export function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function readExif(image: MediaPart) {
  try {
    const buf = Buffer.from(image.data, "base64");
    const out = await exifr.parse(buf, { gps: true, pick: ["DateTimeOriginal", "CreateDate", "latitude", "longitude"] });
    const lat = typeof out?.latitude === "number" ? out.latitude : null;
    const lng = typeof out?.longitude === "number" ? out.longitude : null;
    const t = out?.DateTimeOriginal ?? out?.CreateDate;
    return { lat, lng, takenAt: t instanceof Date && !isNaN(+t) ? t : null };
  } catch {
    return { lat: null, lng: null, takenAt: null };
  }
}

const AiSchema = z.object({ same_place: z.boolean().nullable(), fixed: z.boolean(), confidence: z.number().min(0).max(1), reason: z.string() });
const aiJsonSchema = {
  type: "object",
  properties: {
    same_place: { type: ["boolean", "null"] }, fixed: { type: "boolean" },
    confidence: { type: "number" }, reason: { type: "string" },
  },
  required: ["same_place", "fixed", "confidence", "reason"],
};

export async function aiCompare(category: string, summary: string, before: MediaPart | null, after: MediaPart) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY missing");
  const ai = new GoogleGenAI({ apiKey });
  const prompt = `You verify civic repair work for the Indore Municipal Corporation. Be strict and honest.
Complaint category: ${category}. Citizen's description: "${summary}".
${before ? "Image 1 is the citizen's BEFORE photo. Image 2 is the officer's AFTER photo." : "There is no before photo. The only image is the officer's AFTER photo."}
Answer:
- same_place: ${before ? "true only if both photos clearly show the same spot (matching buildings, walls, road features, objects). null if impossible to tell." : "null (no before photo)."}
- fixed: true only if the AFTER photo clearly shows this specific problem resolved (garbage removed, pothole filled, light working, drain clear...). If the photo is unrelated, blurry, dark, or the problem is still visible, false.
- confidence: 0–1. reason: one short sentence a supervisor can read.`;
  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  if (before) parts.push({ inlineData: before });
  parts.push({ inlineData: after });
  const models = [
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    ...(process.env.GEMINI_FALLBACK_MODELS ?? "gemini-3.1-flash-lite,gemini-3.5-flash").split(",").map((s) => s.trim()).filter(Boolean),
  ];
  const errors: string[] = [];
  for (const model of models) {
    try {
      const res = await ai.models.generateContent({
        model, contents: [{ role: "user", parts }],
        config: { responseMimeType: "application/json", responseJsonSchema: aiJsonSchema, temperature: 0.1, abortSignal: AbortSignal.timeout(20000) },
      });
      return { ...AiSchema.parse(JSON.parse(res.text ?? "{}")), model };
    } catch (e) {
      errors.push(`${model}: ${String(e).slice(0, 120)}`);
    }
  }
  throw new Error(`AI check failed: ${errors.join(" | ")}`);
}

export async function checkFix(input: {
  complaint: { lat: number; lng: number; createdAt: Date; category: string; summary: string };
  before: MediaPart | null;
  after: MediaPart;
  device?: { lat: number; lng: number; accuracy?: number } | null;
  /** EXIF read in the browser before the photo was shrunk (shrinking strips EXIF). */
  browserExif?: { lat: number | null; lng: number | null; takenAt: Date | null } | null;
  now?: Date;
}): Promise<FixCheck> {
  const now = input.now ?? new Date();
  const fileExif = await readExif(input.after);
  const be = input.browserExif;
  const fromFile = fileExif.lat !== null || fileExif.takenAt !== null;
  const exif = fromFile ? fileExif : { lat: be?.lat ?? null, lng: be?.lng ?? null, takenAt: be?.takenAt ?? null };
  const exifSrc = fromFile ? "file" : "browser";
  const reasons: string[] = [];

  // 1. PLACE
  const where = exif.lat !== null && exif.lng !== null ? { lat: exif.lat, lng: exif.lng, source: exifSrc === "file" ? ("photo_gps" as const) : ("photo_gps_browser" as const) }
    : input.device ? { ...input.device, source: "device_gps" as const } : null;
  const meters = where ? Math.round(haversine(input.complaint, where)) : null;
  // Device GPS is less precise: allow its reported accuracy on top, capped at 30 m extra.
  const slack = where?.source === "device_gps" ? Math.min(input.device?.accuracy ?? 0, 30) : 0;
  const placeOk = meters !== null && meters <= MAX_DISTANCE_M + slack;
  if (meters === null) reasons.push("No location on the photo or device, so the spot can't be verified.");
  else if (!placeOk) reasons.push(`Photo taken ${meters} m from the complaint (limit ${MAX_DISTANCE_M} m).`);

  // 2. TIME
  const takenAt = exif.takenAt ?? now;
  const timeOk = takenAt.getTime() > input.complaint.createdAt.getTime() && takenAt.getTime() <= now.getTime() + 5 * 60_000;
  if (!timeOk) reasons.push(exif.takenAt && takenAt <= input.complaint.createdAt
    ? "The photo was taken before the complaint was filed." : "The photo's time looks wrong.");

  // 3. AI
  let aiRes: FixCheck["ai"];
  try {
    const r = await aiCompare(input.complaint.category, input.complaint.summary, input.before, input.after);
    const ok = r.fixed && r.same_place !== false && r.confidence >= 0.6;
    aiRes = { ok, samePlace: r.same_place, fixed: r.fixed, confidence: r.confidence, reason: r.reason, model: r.model };
    if (!r.fixed) reasons.push(`AI: problem not visibly fixed. ${r.reason}`);
    else if (r.same_place === false) reasons.push(`AI: this doesn't look like the same spot. ${r.reason}`);
    else if (r.confidence < 0.6) reasons.push(`AI not confident (${Math.round(r.confidence * 100)}%). ${r.reason}`);
  } catch (e) {
    aiRes = { ok: false, samePlace: null, fixed: false, confidence: 0, reason: "AI check unavailable", model: null };
    reasons.push(`AI check could not run (${String(e).slice(0, 80)}).`);
  }

  return {
    ok: placeOk && timeOk && aiRes.ok,
    place: { ok: placeOk, meters, source: where?.source ?? "none" },
    time: { ok: timeOk, takenAt: takenAt.toISOString(), source: exif.takenAt ? (exifSrc === "file" ? "photo_exif" : "photo_exif_browser") : "upload_time" },
    ai: aiRes,
    reasons,
    checkedAt: now.toISOString(),
  };
}
