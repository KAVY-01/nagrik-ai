import { createHmac, timingSafeEqual } from "node:crypto";
import type { MediaPart } from "./triage";

const sid = () => process.env.TWILIO_ACCOUNT_SID ?? "";
const token = () => process.env.TWILIO_AUTH_TOKEN ?? "";
const basicAuth = () => "Basic " + Buffer.from(`${sid()}:${token()}`).toString("base64");

/**
 * Twilio request signature check: HMAC-SHA1(authToken, url + sorted(key+value)), base64.
 * https://www.twilio.com/docs/usage/security#validating-requests
 */
export function validTwilioSignature(url: string, params: Record<string, string>, signature: string | null): boolean {
  if (!signature || !token()) return false;
  const data = url + Object.keys(params).sort().map((k) => k + params[k]).join("");
  const expected = createHmac("sha1", token()).update(Buffer.from(data, "utf-8")).digest("base64");
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Download an inbound media file (Twilio media URLs need basic auth). */
export async function fetchMedia(url: string, contentType: string): Promise<MediaPart> {
  const res = await fetch(url, { headers: { Authorization: basicAuth() }, redirect: "follow" });
  if (!res.ok) throw new Error(`media download failed: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 15 * 1024 * 1024) throw new Error("media too large");
  // WhatsApp voice notes arrive as audio/ogg (opus). Gemini accepts audio/ogg.
  return { mimeType: contentType.split(";")[0], data: buf.toString("base64") };
}

/** Send a WhatsApp message via the Twilio REST API. */
export async function sendWhatsApp(to: string, body: string): Promise<void> {
  const from = process.env.TWILIO_WHATSAPP_FROM;
  if (!from) throw new Error("TWILIO_WHATSAPP_FROM missing");
  const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid()}/Messages.json`, {
    method: "POST",
    headers: { Authorization: basicAuth(), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ From: from, To: to, Body: body.slice(0, 1500) }),
  });
  if (!res.ok) throw new Error(`twilio send failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
}

/** Empty TwiML, or a short immediate reply. */
export function twiml(message?: string): Response {
  const esc = (s: string) => s.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!);
  const xml = `<?xml version="1.0" encoding="UTF-8"?><Response>${message ? `<Message>${esc(message)}</Message>` : ""}</Response>`;
  return new Response(xml, { headers: { "Content-Type": "text/xml" } });
}
