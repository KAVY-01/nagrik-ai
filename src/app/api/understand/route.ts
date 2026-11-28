import { smallTalk, understand } from "@/lib/understand";
import { rateLimit } from "@/lib/ratelimit";
import type { MediaPart } from "@/lib/triage";

export const maxDuration = 30;
const MAX_BYTES = 8 * 1024 * 1024;

async function toPart(f: FormDataEntryValue | null): Promise<MediaPart | undefined> {
  if (!f || typeof f === "string" || f.size === 0) return undefined;
  if (f.size > MAX_BYTES) throw new Error("File too large (max 8 MB)");
  return { mimeType: f.type, data: Buffer.from(await f.arrayBuffer()).toString("base64") };
}

// POST multipart/form-data: text?, image?, audio?  →  what the bot understood (nothing is filed yet).
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const text = (form.get("text") as string | null)?.trim() || undefined;
    const image = await toPart(form.get("image"));
    const audio = await toPart(form.get("audio"));
    if (!text && !image && !audio) return Response.json({ error: "Send text, image or audio" }, { status: 400 });
    // Greetings are answered without AI, so they don't count against the limit.
    const st = !image && !audio ? smallTalk(text) : null;
    if (st) return Response.json({ kind: "smalltalk", reply: st });
    const wait = await rateLimit(req, "web-understand");
    if (wait) return Response.json({ error: `Too many messages from this connection. Please try again in ${Math.ceil(wait / 60)} min.` }, { status: 429 });
    return Response.json(await understand({ text, image, audio }));
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 500 });
  }
}
