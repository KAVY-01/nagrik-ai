import { attachLocation, confirmCategory, createComplaint, hashPhone } from "./complaints";
import { citizenConfirm, citizenFixPhoto } from "./fixloop";
import { sql } from "./db";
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

const FIXED = /\b(fixed|solved|resolved|done|repaired|cleaned|theek|thik|ho gaya)\b|ठीक|हो गया|साफ/i;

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

  // "Fixed" + photo → the citizen's own after photo for their complaint (caption may name NGR-xxxx)
  const saysFixed = FIXED.test(body) || /NGR-\d+/i.test(body);
  if (saysFixed && !m.media.some((x) => x.kind === "image") && FIXED.test(body)) {
    return "📸 Great! Send a *photo of the same spot* now, with the word *fixed* in the caption, and I'll check it.";
  }
  if (saysFixed && m.media.some((x) => x.kind === "image")) {
    const ph = hashPhone(m.phone)!;
    const named = body.match(/NGR-\d+/i)?.[0]?.toUpperCase();
    const [c] = named
      ? await sql()`select public_id from complaints where public_id = ${named} and phone_hash = ${ph}`
      : await sql()`select public_id from complaints where phone_hash = ${ph} and parent_id is null and lat is not null
                      and status not in ('closed','awaiting_location') order by created_at desc limit 1`;
    if (!c) return named ? `I couldn't find ${named} among your complaints.` : "I couldn't find an open complaint from this number to check against.";
    const photo = await m.media.find((x) => x.kind === "image")!.load();
    const r = await citizenFixPhoto(c.public_id, { phoneHash: ph }, photo, null, null);
    if (!r.ok) return r.error === "already_closed" ? `${c.public_id} is already closed. 🎉` : "Sorry, I couldn't check that photo.";
    return r.fixed
      ? `✅ Checked: ${c.public_id} looks fixed in your photo (${r.aiReason}). It's now *closed*. Thank you!`
      : `🔍 ${c.public_id} is still open: ${r.reasons.join(" ")}\nIf it really is fixed, send a clearer photo from the same spot.`;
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
