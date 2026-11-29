import { submitFix } from "@/lib/fixloop";
import { officerOk } from "@/lib/secure";

export const maxDuration = 60;
const num = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

// POST multipart: photo (file), lat, lng, accuracy (the officer's device location at upload)
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!officerOk(req)) return Response.json({ error: "Wrong passcode" }, { status: 401 });
  const { id } = await ctx.params;
  try {
    const form = await req.formData();
    const f = form.get("photo");
    if (!f || typeof f === "string" || f.size === 0) return Response.json({ error: "Attach the after photo" }, { status: 400 });
    if (f.size > 8 * 1024 * 1024) return Response.json({ error: "Photo too large (max 8 MB)" }, { status: 400 });
    const lat = num(form.get("lat")), lng = num(form.get("lng")), acc = num(form.get("accuracy"));
    const device = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng, accuracy: Number.isFinite(acc) ? acc : undefined } : null;
    const el = num(form.get("exif_lat")), eg = num(form.get("exif_lng")), et = form.get("exif_time");
    const am = form.get("ai_meta"), aiMeta = typeof am === "string" && am ? am.slice(0, 300) : null;
    const browserExif = Number.isFinite(el) || typeof et === "string" || aiMeta
      ? { lat: Number.isFinite(el) ? el : null, lng: Number.isFinite(eg) ? eg : null, takenAt: typeof et === "string" && !isNaN(Date.parse(et)) ? new Date(et) : null, aiMeta }
      : null;
    const out = await submitFix(id, { mimeType: f.type || "image/jpeg", data: Buffer.from(await f.arrayBuffer()).toString("base64") }, device, browserExif);
    return Response.json(out);
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 500 });
  }
}
