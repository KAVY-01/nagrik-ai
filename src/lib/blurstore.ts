import { randomUUID } from "node:crypto";
import { storage } from "./db";

/** Uploads a blurred JPEG next to the original; returns its path, or null if there is nothing (blur failed). */
export async function uploadBlurred(complaintId: string, blurred: { jpeg: Buffer } | null): Promise<string | null> {
  if (!blurred) return null;
  const path = `${complaintId}/public-${randomUUID()}.jpg`;
  const { error } = await storage().upload(path, blurred.jpeg, { contentType: "image/jpeg" });
  if (error) { console.error("blurred upload failed", error.message); return null; }
  return path;
}
