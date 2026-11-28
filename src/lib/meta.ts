import { createHmac, timingSafeEqual } from "node:crypto";
import type { MediaPart } from "./triage";

// Meta WhatsApp Cloud API. Docs: developers.facebook.com/documentation/business-messaging/whatsapp
const graph = () => `https://graph.facebook.com/${process.env.META_GRAPH_VERSION ?? "v23.0"}`;
const token = () => process.env.META_WA_TOKEN ?? "";

/** X-Hub-Signature-256 = "sha256=" + HMAC-SHA256(app secret, raw body). */
export function validMetaSignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.META_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = "sha256=" + createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(header);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Media arrives as an ID: look up its URL, then download with the same bearer token. */
export async function fetchMetaMedia(mediaId: string): Promise<MediaPart> {
  const meta = await fetch(`${graph()}/${mediaId}`, { headers: { Authorization: `Bearer ${token()}` } });
  if (!meta.ok) throw new Error(`media lookup failed: ${meta.status}`);
  const { url, mime_type } = (await meta.json()) as { url: string; mime_type: string };
  const file = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
  if (!file.ok) throw new Error(`media download failed: ${file.status}`);
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length > 15 * 1024 * 1024) throw new Error("media too large");
  return { mimeType: mime_type.split(";")[0], data: buf.toString("base64") };
}

/** Free-form text reply (allowed inside the 24 h window the citizen opened by messaging us). */
export async function sendMetaText(toDigits: string, body: string): Promise<void> {
  const res = await fetch(`${graph()}/${process.env.META_WA_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: toDigits, type: "text", text: { body: body.slice(0, 4000) } }),
  });
  if (!res.ok) throw new Error(`meta send failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
}

export type MetaMessage = {
  from: string; id: string; type: string;
  text?: { body: string };
  image?: { id: string; caption?: string };
  audio?: { id: string };
  location?: { latitude: number; longitude: number };
  interactive?: { type: string; button_reply?: { id: string; title: string } };
};

/** WhatsApp message with up to 3 reply buttons (ids come back in the webhook as interactive.button_reply.id). */
export async function sendMetaButtons(toDigits: string, body: string, buttons: Array<{ id: string; title: string }>): Promise<void> {
  const res = await fetch(`${graph()}/${process.env.META_WA_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", recipient_type: "individual", to: toDigits, type: "interactive",
      interactive: { type: "button", body: { text: body.slice(0, 1000) }, action: { buttons: buttons.slice(0, 3).map((b) => ({ type: "reply", reply: { id: b.id, title: b.title.slice(0, 20) } })) } },
    }),
  });
  if (!res.ok) throw new Error(`meta buttons failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
}

/** WhatsApp's built-in "Send location" button (interactive location request). */
export async function sendMetaLocationRequest(toDigits: string, body: string): Promise<void> {
  const res = await fetch(`${graph()}/${process.env.META_WA_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", recipient_type: "individual", to: toDigits, type: "interactive",
      interactive: { type: "location_request_message", body: { text: body.slice(0, 1024) }, action: { name: "send_location" } },
    }),
  });
  if (!res.ok) throw new Error(`meta location request failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
}
