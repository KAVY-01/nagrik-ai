// Is this photo AI-made? Three independent signals, strongest first:
//  1. LABELS in the file: Google (Gemini/Imagen), OpenAI, Adobe and others write a "made by AI" tag into the
//     image file (IPTC digitalSourceType "trainedAlgorithmicMedia", inside C2PA credentials too; "Made with Google AI").
//     A C2PA credential alone is NOT treated as AI: some phones (e.g. Pixel) sign every real photo with one.
//     Hard evidence. Only survives if the original file is uploaded (WhatsApp and screenshots strip it), so the
//     browser also scans the original file before shrinking it and sends what it found ("ai_meta").
//  2. WATERMARK: Gemini app images carry a small sparkle ✦ in the bottom-right corner. We crop that corner,
//     enlarge it and ask the vision model to look for it (plus other AI tells: warped text, impossible details).
//  3. PIXELS: camera sensors leave fine grain ("noise") in every photo; AI images are unusually smooth.
//     We measure it (Immerkær's noise estimate). It is only a supporting hint, never a reason on its own,
//     because heavy compression and night-mode smoothing also lower it.
import sharp from "sharp";
import type { MediaPart } from "./triage";

/** Text markers AI generators write into image files (XMP / IPTC / C2PA). Lower-case. */
export const AI_MARKERS = [
  "trainedalgorithmicmedia", "compositewithtrainedalgorithmicmedia", "made with google ai", "google ai", "synthid",
  "imagen", "gemini", "openai", "dall-e", "dall·e", "chatgpt", "midjourney",
  "adobe firefly", "stable diffusion", "stability ai", "ideogram", "leonardo.ai", "flux",
];

/** Search a file's bytes for AI-generator labels. Returns the labels found ("" if none). */
export function aiLabelsIn(buf: Buffer): string[] {
  // Labels live in the header (XMP/IPTC) or a C2PA box; scanning the first 2 MB and last 256 KB is enough.
  const head = buf.subarray(0, 2 * 1024 * 1024).toString("latin1").toLowerCase();
  const tail = buf.length > 2 * 1024 * 1024 ? buf.subarray(Math.max(0, buf.length - 256 * 1024)).toString("latin1").toLowerCase() : "";
  const hay = head + tail;
  // "flux"/"gemini"/"imagen" are short words: only count them inside metadata, near a software/creator field.
  const strong = AI_MARKERS.filter((m) => !["flux", "gemini", "imagen", "google ai"].includes(m) && hay.includes(m));
  const weak = ["gemini", "imagen", "google ai", "flux"].filter((m) =>
    new RegExp(`(creatortool|software|generator|digitalsourcetype|credit)[^<>]{0,120}${m}|${m}[^<>]{0,60}(generated|ai-generated)`, "i").test(hay));
  return [...new Set([...strong, ...weak])];
}

/** The bottom-right corner, enlarged, where Gemini puts its ✦ watermark. */
export async function cornerCrop(image: MediaPart): Promise<MediaPart | null> {
  try {
    const img = sharp(Buffer.from(image.data, "base64")).rotate();
    const { width = 0, height = 0 } = await img.metadata();
    if (!width || !height) return null;
    const w = Math.max(64, Math.round(width * 0.22)), h = Math.max(64, Math.round(height * 0.22));
    const out = await sharp(Buffer.from(image.data, "base64")).rotate()
      .extract({ left: width - w, top: height - h, width: w, height: h })
      .resize({ width: 512, height: 512, fit: "inside" }).jpeg({ quality: 90 }).toBuffer();
    return { mimeType: "image/jpeg", data: out.toString("base64") };
  } catch { return null; }
}

/** Camera-grain estimate (Immerkær 1996) on a 768-px grey copy. Real phone photos are usually ≥ ~1.5; very smooth is < ~0.8. */
export async function grain(image: MediaPart): Promise<number | null> {
  try {
    const { data, info } = await sharp(Buffer.from(image.data, "base64")).rotate().greyscale()
      .resize({ width: 768, height: 768, fit: "inside", withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true });
    const W = info.width, H = info.height;
    if (W < 16 || H < 16) return null;
    let sum = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const p = (yy: number, xx: number) => data[yy * W + xx];
      const v = p(y - 1, x - 1) - 2 * p(y - 1, x) + p(y - 1, x + 1) - 2 * p(y, x - 1) + 4 * p(y, x) - 2 * p(y, x + 1) + p(y + 1, x - 1) - 2 * p(y + 1, x) + p(y + 1, x + 1);
      sum += Math.abs(v);
    }
    return Math.round(Math.sqrt(Math.PI / 2) * (sum / (6 * (W - 2) * (H - 2))) * 100) / 100;
  } catch { return null; }
}

/** Does the file have a real camera's fingerprint (maker + model in EXIF)? */
export async function cameraMade(image: MediaPart): Promise<string | null> {
  try {
    const exifr = (await import("exifr")).default;
    const e = await exifr.parse(Buffer.from(image.data, "base64"), { pick: ["Make", "Model"] });
    return e?.Make || e?.Model ? `${e.Make ?? ""} ${e.Model ?? ""}`.trim() : null;
  } catch { return null; }
}
