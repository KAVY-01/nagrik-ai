import { triage, type MediaPart } from "@/lib/triage";

export const maxDuration = 30;

const MAX_BYTES = 8 * 1024 * 1024;

async function toPart(f: FormDataEntryValue | null): Promise<MediaPart | undefined> {
  if (!f || typeof f === "string" || f.size === 0) return undefined;
  if (f.size > MAX_BYTES) throw new Error("File too large (max 8 MB)");
  return { mimeType: f.type, data: Buffer.from(await f.arrayBuffer()).toString("base64") };
}

// POST multipart/form-data: text?, image? (file), audio? (file)
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const text = (form.get("text") as string | null)?.trim() || undefined;
    const image = await toPart(form.get("image"));
    const audio = await toPart(form.get("audio"));
    if (!text && !image && !audio) {
      return Response.json({ error: "Send text, image or audio" }, { status: 400 });
    }
    return Response.json(await triage({ text, image, audio }));
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Triage failed";
    return Response.json({ error: msg }, { status: 500 });
  }
}
