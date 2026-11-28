import { attachLocation, confirmCategory, createComplaint, hashPhone } from "./complaints";
import { citizenConfirm } from "./fixloop";
import type { MediaPart } from "./triage";
import { smallTalk } from "./understand";

// Shared WhatsApp conversation logic for every provider (Twilio, Meta). Providers only parse + send.

export const HELP =
  "Namaste! This is Nagrik AI, for civic problems anywhere in India (ward-level in Indore).\nSend a *photo* or *voice note* of the problem (garbage, pothole, streetlight, drain, water leak…) and share your *location* 📍.\n\nनमस्ते! यह नागरिक AI है, पूरे भारत की नागरिक समस्याओं के लिए।\nसमस्या की *फोटो* या *वॉइस नोट* भेजें (कचरा, गड्ढा, स्ट्रीटलाइट, नाली, पानी का रिसाव…) और अपनी *लोकेशन* 📍 शेयर करें।";

export type Incoming = {
  phone: string;                 // normalised "+91…" so the same person hashes the same on any provider
  text?: string;
  lat?: number;
  lng?: number;
  media: Array<{ kind: "image" | "audio"; load: () => Promise<MediaPart> }>;
  buttonId?: string;           // WhatsApp reply-button id, e.g. "fix_yes:NGR-0012"
};

export const normalisePhone = (p: string) => "+" + p.replace(/^whatsapp:/, "").replace(/[^\d]/g, "");

/** Is this message answerable instantly (no AI, no DB)? */
export const quickReply = (m: Incoming): string | null => {
  if (m.media.length || m.lat !== undefined || m.buttonId) return null;
  const t = (m.text ?? "").trim();
  if (/^[12]$/.test(t)) return null;                        // answer to "is this about X?"
  // Greetings, "ok", thanks, or too short to be a complaint → a friendly answer, no AI call
  if (/^(help|start|menu|join .*)$/i.test(t)) return HELP;
  return smallTalk(t);
};

/** True when the AI will run, so it's worth sending "checking…" first. */
export const isSlow = (m: Incoming) => m.media.length > 0 || (!!m.text && !/^[12]$/.test(m.text.trim()) && m.lat === undefined);

/** Full handling. Returns the reply text to send back. */
export async function handleIncoming(m: Incoming): Promise<string> {
  const body = (m.text ?? "").trim();

  // "Is it fixed?" buttons
  const fix = m.buttonId?.match(/^fix_(yes|no):(NGR-\d+)$/);
  if (fix) {
    const yes = fix[1] === "yes";
    const r = await citizenConfirm(fix[2], yes, { phoneHash: hashPhone(m.phone) ?? undefined });
    if (!r.ok) return r.error === "not_waiting" ? `${fix[2]} is not waiting for your answer any more.` : "Sorry, I couldn't record that answer.";
    return yes ? `Thank you! ${fix[2]} is now closed.` : `Thanks for telling us. ${fix[2]} is reopened and goes back to the department.`;
  }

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
