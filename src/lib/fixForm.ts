// Server side: read the after-photo form (photo + device location + EXIF read in the browser).
import type { MediaPart } from "./triage";

const num = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

export async function readFixForm(form: FormData): Promise<{ photo: MediaPart; device: { lat: number; lng: number; accuracy?: number } | null;
  exif: { lat: number | null; lng: number | null; takenAt: Date | null; aiMeta?: string | null } | null } | { error: string }> {
  const f = form.get("photo");
  if (!f || typeof f === "string" || f.size === 0) return { error: "Attach the after photo" };
  if (f.size > 8 * 1024 * 1024) return { error: "Photo too large (max 8 MB)" };
  const lat = num(form.get("lat")), lng = num(form.get("lng")), acc = num(form.get("accuracy"));
  const device = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng, accuracy: Number.isFinite(acc) ? acc : undefined } : null;
  const el = num(form.get("exif_lat")), eg = num(form.get("exif_lng")), et = form.get("exif_time");
  const am = form.get("ai_meta"), aiMeta = typeof am === "string" && am ? am.slice(0, 300) : null;
  const exif = Number.isFinite(el) || typeof et === "string" || aiMeta
    ? { lat: Number.isFinite(el) ? el : null, lng: Number.isFinite(eg) ? eg : null, takenAt: typeof et === "string" && !isNaN(Date.parse(et)) ? new Date(et) : null, aiMeta }
    : null;
  return { photo: { mimeType: f.type || "image/jpeg", data: Buffer.from(await f.arrayBuffer()).toString("base64") }, device, exif };
}
