import { after } from "next/server";
import { handleIncoming, isSlow, normalisePhone, quickReply, type Incoming } from "@/lib/inbox";
import { fetchMedia, sendWhatsApp, twiml, validTwilioSignature } from "@/lib/twilio";

export const maxDuration = 60;

// Twilio WhatsApp webhook (backup provider; main one is /api/meta-whatsapp).
export async function POST(req: Request) {
  const raw = await req.text();
  const params = Object.fromEntries(new URLSearchParams(raw)) as Record<string, string>;

  const base = process.env.PUBLIC_BASE_URL
    ?? `${req.headers.get("x-forwarded-proto") ?? "https"}://${req.headers.get("x-forwarded-host") ?? req.headers.get("host")}`;
  const url = base + new URL(req.url).pathname;
  if (!validTwilioSignature(url, params, req.headers.get("x-twilio-signature"))) {
    console.warn("whatsapp: bad signature for", url);
    return new Response("forbidden", { status: 403 });
  }

  const from = params.From; // "whatsapp:+91…"
  const numMedia = Math.min(Number(params.NumMedia ?? 0), 3);
  const m: Incoming = {
    phone: normalisePhone(from),
    text: params.Body,
    lat: params.Latitude ? Number(params.Latitude) : undefined,
    lng: params.Longitude ? Number(params.Longitude) : undefined,
    media: Array.from({ length: numMedia }, (_, i) => ({ type: params[`MediaContentType${i}`] ?? "", url: params[`MediaUrl${i}`] }))
      .filter((x) => x.url && (x.type.startsWith("image/") || x.type.startsWith("audio/")))
      .map((x) => ({ kind: x.type.startsWith("image/") ? ("image" as const) : ("audio" as const), load: () => fetchMedia(x.url, x.type) })),
  };

  const quick = quickReply(m);
  if (quick) return twiml(quick);

  after(async () => {
    try {
      await sendWhatsApp(from, await handleIncoming(m));
    } catch (e) {
      console.error("whatsapp processing failed", e);
      await sendWhatsApp(from, "⚠️ Sorry, something went wrong on our side. Please try again in a minute.").catch(() => {});
    }
  });
  return twiml(isSlow(m) ? "⏳ Got it, checking your complaint…" : undefined);
}
