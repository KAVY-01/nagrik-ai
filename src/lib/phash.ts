import sharp from "sharp";
import type { MediaPart } from "./triage";

// Photo fingerprint (64-bit difference hash). Survives resizing, re-compression and WhatsApp forwarding,
// so the same photo uploaded twice gives (nearly) the same number. Heavy cropping changes it.
export const REUSE_MAX_BITS = 6; // ≤ 6 of 64 bits different = same photo

export async function photoHash(image: MediaPart | Buffer): Promise<bigint | null> {
  try {
    const buf = Buffer.isBuffer(image) ? image : Buffer.from(image.data, "base64");
    const px = await sharp(buf).rotate().greyscale().resize(9, 8, { fit: "fill" }).raw().toBuffer();
    let h = BigInt(0);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) h = (h << BigInt(1)) | BigInt(px[y * 9 + x] > px[y * 9 + x + 1] ? 1 : 0);
    return BigInt.asIntN(64, h); // fits Postgres bigint
  } catch { return null; }
}
