import { attachLocation, confirmCategory, createComplaint } from "./complaints";
import type { MediaPart } from "./triage";

// Shared WhatsApp conversation logic for every provider (Twilio, Meta). Providers only parse + send.

export const HELP =
  "🙏 Namaste! This is Nagrik AI for Indore.\nSend a *photo* or *voice note* of the problem (garbage, pothole, streetlight, drain, water leak…) and share your *location* 📍.\n\nफोटो या वॉइस नोट भेजें और लोकेशन 📍 शेयर करें।";

export type Incoming = {
  phone: string;                 // normalised "+91…" so the same person hashes the same on any provider
  text?: string;
  lat?: number;
  lng?: number;
  media: Array<{ kind: "image" | "audio"; load: () => Promise<MediaPart> }>;
};

export const normalisePhone = (p: string) => "+" + p.replace(/^whatsapp:/, "").replace(/[^\d]/g, "");

const GREETING = /^(hi|hii+|hello|hey|namaste|namaskar|help|start|join .*)$/i;

/** Is this message answerable instantly (no AI, no DB)? */
export const quickReply = (m: Incoming): string | null => {
  if (m.media.length || m.lat !== undefined) return null;
  const t = (m.text ?? "").trim();
  if (/^[12]$/.test(t)) return null;                        // answer to "is this about X?"
  // Greetings, or too short to be a complaint (".", "ok", "👍") → instructions, no AI call
  return GREETING.test(t) || t.replace(/[^\p{L}\p{N}]/gu, "").length < 3 ? HELP : null;
};

/** True when the AI will run, so it's worth sending "checking…" first. */
export const isSlow = (m: Incoming) => m.media.length > 0 || (!!m.text && !/^[12]$/.test(m.text.trim()) && m.lat === undefined);

/** Full handling. Returns the reply text to send back. */
export async function handleIncoming(m: Incoming): Promise<string> {
  const body = (m.text ?? "").trim();

  if (m.lat !== undefined && m.lng !== undefined && !m.media.length) {
    return (await attachLocation(m.phone, m.lat, m.lng)) ?? "📍 Got your location. Now send a photo or voice note of the problem.";
  }
  if (!m.media.length && /^[12]$/.test(body)) {
    const r = await confirmCategory(m.phone, body === "1");
    if (r) return r;
  }

  let image: MediaPart | undefined, audio: MediaPart | undefined;
  for (const item of m.media.slice(0, 3)) {
    if (item.kind === "image" && !image) image = await item.load();
    if (item.kind === "audio" && !audio) audio = await item.load();
  }
  if (!body && !image && !audio) return HELP;

  const out = await createComplaint({ text: body || undefined, image, audio, lat: m.lat, lng: m.lng, channel: "whatsapp", phone: m.phone });
  return out.reply;
}
