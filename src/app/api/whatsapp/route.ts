import { after } from "next/server";
import { attachLocation, confirmCategory, createComplaint } from "@/lib/complaints";
import { fetchMedia, sendWhatsApp, twiml, validTwilioSignature } from "@/lib/twilio";
import type { MediaPart } from "@/lib/triage";

export const maxDuration = 60;

const HELP =
  "🙏 Namaste! This is Nagrik AI for Indore.\nSend a *photo* or *voice note* of the problem (garbage, pothole, streetlight, drain, water leak…) and share your *location* 📍.\n\nफोटो या वॉइस नोट भेजें और लोकेशन 📍 शेयर करें।";

// Twilio calls this for every incoming WhatsApp message.
export async function POST(req: Request) {
  const raw = await req.text();
  const params = Object.fromEntries(new URLSearchParams(raw)) as Record<string, string>;

  // 1. Reject anything not signed by Twilio. Public URL must match what Twilio called exactly.
  const base = process.env.PUBLIC_BASE_URL
    ?? `${req.headers.get("x-forwarded-proto") ?? "https"}://${req.headers.get("x-forwarded-host") ?? req.headers.get("host")}`;
  const url = base + new URL(req.url).pathname;
  if (!validTwilioSignature(url, params, req.headers.get("x-twilio-signature"))) {
    console.warn("whatsapp: bad signature for", url);
    return new Response("forbidden", { status: 403 });
  }

  const from = params.From; // "whatsapp:+91..."
  const body = (params.Body ?? "").trim();
  const numMedia = Number(params.NumMedia ?? 0);
  const lat = params.Latitude ? Number(params.Latitude) : undefined;
  const lng = params.Longitude ? Number(params.Longitude) : undefined;

  // 2. Quick replies that need no AI
  if (!numMedia && lat === undefined && /^(hi|hello|hey|namaste|help|start|join .*)$/i.test(body)) return twiml(HELP);

  // 3. Everything else: answer Twilio immediately, do the slow work after the response
  after(async () => {
    try {
      let reply: string | null = null;

      if (lat !== undefined && lng !== undefined && !numMedia) {
        reply = await attachLocation(from, lat, lng);
        if (reply === null) reply = "📍 Got your location. Now send a photo or voice note of the problem.";
      } else if (!numMedia && /^[12]$/.test(body)) {
        reply = await confirmCategory(from, body === "1");
      }

      if (reply === null) {
        let image: MediaPart | undefined, audio: MediaPart | undefined;
        for (let i = 0; i < Math.min(numMedia, 3); i++) {
          const type = params[`MediaContentType${i}`] ?? "";
          const url = params[`MediaUrl${i}`];
          if (!url) continue;
          if (type.startsWith("image/") && !image) image = await fetchMedia(url, type);
          else if (type.startsWith("audio/") && !audio) audio = await fetchMedia(url, type);
        }
        if (!body && !image && !audio) reply = HELP;
        else {
          const out = await createComplaint({ text: body || undefined, image, audio, lat, lng, channel: "whatsapp", phone: from });
          reply = out.reply;
        }
      }
      await sendWhatsApp(from, reply);
    } catch (e) {
      console.error("whatsapp processing failed", e);
      await sendWhatsApp(from, "⚠️ Sorry, something went wrong on our side. Please try again in a minute.").catch(() => {});
    }
  });

  const slow = numMedia > 0 || (body.length > 0 && !/^[12]$/.test(body) && lat === undefined);
  return twiml(slow ? "⏳ Got it, checking your complaint…" : undefined);
}
