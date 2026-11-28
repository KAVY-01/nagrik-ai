import { GoogleGenAI } from "@google/genai";
import sharp, { type OverlayOptions } from "sharp";
import { z } from "zod";
import type { MediaPart } from "./triage";

// DPDP: before any photo is shown outside the officer view, faces and number plates are found by the AI
// and blurred in code. If detection fails, the photo is NOT made public (caller gets null).

const BoxSchema = z.object({ boxes: z.array(z.object({ label: z.string(), box_2d: z.array(z.number()).length(4) })) });
const jsonSchema = {
  type: "object",
  properties: { boxes: { type: "array", items: { type: "object", properties: { label: { type: "string", enum: ["face", "plate"] }, box_2d: { type: "array", items: { type: "number" } } }, required: ["label", "box_2d"] } } },
  required: ["boxes"],
};

async function detect(image: MediaPart) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY missing");
  const ai = new GoogleGenAI({ apiKey });
  const models = [process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", ...(process.env.GEMINI_FALLBACK_MODELS ?? "gemini-3.1-flash-lite,gemini-3.5-flash").split(",").map((s) => s.trim()).filter(Boolean)];
  let last: unknown;
  for (const model of models) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts: [
          { text: "Find every human face (even small, partial or in the background) and every vehicle number plate in this photo. Return box_2d as [ymin, xmin, ymax, xmax] normalised to 0-1000. If there are none, return an empty list. Err on the side of including uncertain ones." },
          { inlineData: image },
        ] }],
        config: { responseMimeType: "application/json", responseJsonSchema: jsonSchema, temperature: 0, abortSignal: AbortSignal.timeout(15000) },
      });
      return BoxSchema.parse(JSON.parse(res.text ?? "{}")).boxes;
    } catch (e) { last = e; }
  }
  throw last instanceof Error ? last : new Error("detection failed");
}

/** Returns a JPEG with faces/plates blurred (and EXIF stripped), plus how many regions were blurred; null if detection failed. */
export async function blurForPublic(image: MediaPart): Promise<{ jpeg: Buffer; blurred: number } | null> {
  let boxes: Awaited<ReturnType<typeof detect>>;
  try { boxes = await detect(image); } catch (e) { console.error("privacy detect failed", e); return null; }

  const input = sharp(Buffer.from(image.data, "base64")).rotate(); // honour EXIF orientation, then drop metadata
  const base = await input.resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
  const { width = 0, height = 0 } = await sharp(base).metadata();
  if (!width || !height) return null;

  const overlays: OverlayOptions[] = [];
  for (const b of boxes) {
    const [y0, x0, y1, x1] = b.box_2d.map((v) => Math.min(1000, Math.max(0, v)));
    const padX = (x1 - x0) * 0.2, padY = (y1 - y0) * 0.2; // generous margin
    const left = Math.max(0, Math.floor(((x0 - padX) / 1000) * width));
    const top = Math.max(0, Math.floor(((y0 - padY) / 1000) * height));
    const w = Math.min(width - left, Math.ceil(((x1 - x0 + 2 * padX) / 1000) * width));
    const h = Math.min(height - top, Math.ceil(((y1 - y0 + 2 * padY) / 1000) * height));
    if (w < 4 || h < 4) continue;
    // Pixelate hard: shrink to a few blocks then scale back up (stronger than gaussian blur for faces/plates)
    // Big cells (about a fifth of the region, at least 10 px) + heavy blur: text and features become unreadable
    const cell = Math.max(10, Math.round(Math.min(w, h) / 5));
    const tile = await sharp(base).extract({ left, top, width: w, height: h })
      .resize(Math.max(1, Math.round(w / cell)), Math.max(1, Math.round(h / cell)), { kernel: "nearest" })
      .resize(w, h, { kernel: "nearest" }).blur(Math.max(4, Math.min(w, h) / 8)).toBuffer();
    overlays.push({ input: tile, left, top });
  }
  const jpeg = overlays.length ? await sharp(base).composite(overlays).jpeg({ quality: 82 }).toBuffer() : base;
  return { jpeg, blurred: overlays.length };
}
