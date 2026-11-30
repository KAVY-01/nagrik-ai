import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";

// Key derived from the existing PHONE_HASH_SALT, so no new secret has to be set up anywhere.
const key = () => Buffer.from(hkdfSync("sha256", process.env.PHONE_HASH_SALT ?? "", "nagrik-phone-enc", "v1", 32));

export function encryptPhone(phone: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(phone, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64url")).join(".");
}
export function decryptPhone(blob: string): string {
  const [iv, tag, enc] = blob.split(".").map((p) => Buffer.from(p, "base64url"));
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
}

export const newToken = () => randomBytes(18).toString("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const sameHash = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Demo officer access: one shared passcode (OFFICER_PASSCODE). Real deployment: IMC staff login. */
/** Admin-only actions (deleting complaints). A separate, private passcode: never the public demo officer passcode. */
export function adminOk(req: Request): boolean {
  const want = process.env.ADMIN_PASSCODE;
  const got = req.headers.get("x-admin-pass") ?? "";
  return !!want && want.length >= 12 && got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

export function officerOk(req: Request): boolean {
  const want = process.env.OFFICER_PASSCODE;
  const got = req.headers.get("x-officer-pass") ?? "";
  return !!want && got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}
