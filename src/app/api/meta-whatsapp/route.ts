import { after } from "next/server";
import { handleIncoming, isSlow, normalisePhone, quickReply, type Incoming } from "@/lib/inbox";
import { fetchMetaMedia, sendMetaLocationRequest, sendMetaText, validMetaSignature, type MetaMessage } from "@/lib/meta";
import { ASK_LOCATION } from "@/lib/complaints";
import { sql } from "@/lib/db";

export const maxDuration = 60;

// 1. Meta's one-time webhook verification (GET with hub.challenge)
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  if (p.get("hub.mode") === "subscribe" && p.get("hub.verify_token") && p.get("hub.verify_token") === process.env.META_VERIFY_TOKEN) {
    return new Response(p.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("forbidden", { status: 403 });
}

// 2. Incoming messages
export async function POST(req: Request) {
  const raw = await req.text();
  if (!validMetaSignature(raw, req.headers.get("x-hub-signature-256"))) {
    console.warn("meta-whatsapp: bad signature");
    return new Response("forbidden", { status: 403 });
  }

  type Payload = { entry?: Array<{ changes?: Array<{ value?: { messages?: MetaMessage[] } }> }> };
  const payload = JSON.parse(raw) as Payload;
  const messages = payload.entry?.flatMap((e) => e.changes?.flatMap((c) => c.value?.messages ?? []) ?? []) ?? [];

  // Always 200 fast (Meta retries slow/failed webhooks); work happens after the response.
  after(async () => {
    for (const msg of messages) {
      // Meta can deliver the same message twice: process each id once.
      const [fresh] = await sql()`insert into inbound_messages (id, provider) values (${msg.id}, 'meta')
                                  on conflict (id) do nothing returning id`;
      if (!fresh) continue;

      const m: Incoming = {
        phone: normalisePhone(msg.from),
        text: msg.text?.body ?? msg.image?.caption ?? msg.interactive?.button_reply?.title,
        buttonId: msg.interactive?.button_reply?.id,
        lat: msg.location?.latitude,
        lng: msg.location?.longitude,
        media: [
          ...(msg.image ? [{ kind: "image" as const, load: () => fetchMetaMedia(msg.image!.id) }] : []),
          ...(msg.audio ? [{ kind: "audio" as const, load: () => fetchMetaMedia(msg.audio!.id) }] : []),
        ],
      };
      try {
        const quick = quickReply(m);
        if (quick) { await sendMetaText(msg.from, quick); continue; }
        if (isSlow(m) && !m.buttonId) await sendMetaText(msg.from, "⏳ Got it, checking your complaint…");
        const reply = await handleIncoming(m);
        // Asking for the location? Send WhatsApp's one-tap "Send location" button (falls back to plain text).
        if (reply.includes(ASK_LOCATION)) await sendMetaLocationRequest(msg.from, reply).catch(() => sendMetaText(msg.from, reply));
        else await sendMetaText(msg.from, reply);
      } catch (e) {
        console.error("meta-whatsapp processing failed", e);
        await sendMetaText(msg.from, "⚠️ Sorry, something went wrong on our side. Please try again in a minute.").catch(() => {});
      }
    }
  });
  return new Response("ok", { status: 200 });
}
