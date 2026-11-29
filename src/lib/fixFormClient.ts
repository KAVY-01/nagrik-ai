"use client";
import exifr from "exifr";
import { aiLabelsInFile } from "./aiMarkersClient";

/** Browser side: the photo + where the phone is now + the photo's own GPS/time (read before anything strips it). */
export async function buildFixForm(file: File): Promise<FormData> {
  const here = () => new Promise<GeolocationPosition | null>((res) => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition((p) => res(p), () => res(null), { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
  });
  const [pos, ex, aiMeta] = await Promise.all([here(), exifr.parse(file, { gps: true, pick: ["DateTimeOriginal", "CreateDate", "latitude", "longitude"] }).catch(() => null), aiLabelsInFile(file)]);
  const fd = new FormData();
  fd.append("photo", file);
  if (pos) { fd.append("lat", String(pos.coords.latitude)); fd.append("lng", String(pos.coords.longitude)); fd.append("accuracy", String(pos.coords.accuracy)); }
  if (typeof ex?.latitude === "number") { fd.append("exif_lat", String(ex.latitude)); fd.append("exif_lng", String(ex.longitude)); }
  const t = ex?.DateTimeOriginal ?? ex?.CreateDate;
  if (t instanceof Date) fd.append("exif_time", t.toISOString());
  if (aiMeta) fd.append("ai_meta", aiMeta);
  return fd;
}
