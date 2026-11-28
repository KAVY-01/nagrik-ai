import { createComplaint } from "@/lib/complaints";
import type { MediaPart } from "@/lib/triage";
import { rateLimit } from "@/lib/ratelimit";

export const maxDuration = 60;
const MAX_BYTES = 8 * 1024 * 1024;

async function toPart(f: FormDataEntryValue | null): Promise<MediaPart | undefined> {
  if (!f || typeof f === "string" || f.size === 0) return undefined;
  if (f.size > MAX_BYTES) throw new Error("File too large (max 8 MB)");
  return { mimeType: f.type, data: Buffer.from(await f.arrayBuffer()).toString("base64") };
}
const num = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() !== "" ? Number(v) : undefined);

// POST multipart/form-data: text?, image?, audio?, lat?, lng?
export async function POST(req: Request) {
  try {
    const wait = await rateLimit(req, "web-file");
    if (wait) return Response.json({ error: `Too many complaints from this connection. Please try again in ${Math.ceil(wait / 60)} min.` }, { status: 429, headers: { "Retry-After": String(wait) } });
    const form = await req.formData();
    const text = (form.get("text") as string | null)?.trim() || undefined;
    const image = await toPart(form.get("image"));
    const audio = await toPart(form.get("audio"));
    if (!text && !image && !audio) return Response.json({ error: "Send text, image or audio" }, { status: 400 });
    const out = await createComplaint({ text, image, audio, lat: num(form.get("lat")), lng: num(form.get("lng")), channel: "web",
      signedTriage: (form.get("signed") as string | null) || undefined, urgent: form.get("urgent") === "1" });
    return Response.json(out, { status: out.kind === "created" ? 201 : 200 });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 500 });
  }
}
