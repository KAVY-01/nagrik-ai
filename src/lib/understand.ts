import { createHash, createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import { triage, type MediaPart } from "./triage";
import { looksLikeEmergency, looksUrgent, EMERGENCY_REPLY, URGENT_NOTE } from "./emergency";
import { CATEGORY_INFO } from "./categories";

// Step 1 of a chat complaint: read what the person sent BEFORE asking where it is.
// Greetings get a greeting, non-problems are told so, real problems are described back to them.
// The AI result is signed, so filing it later doesn't pay for a second AI call (and can't be forged).

type Triaged = Awaited<ReturnType<typeof triage>>;
export type Input = { text?: string; image?: MediaPart; audio?: MediaPart };

export type Understood =
  | { kind: "smalltalk" | "emergency" | "not_civic"; reply: string }
  | { kind: "complaint"; reply: string; category: string; summary: string; description: string; signed: string; urgent: boolean };

// ---- small talk (no AI call) ----
const GREETING = /^(hi+|hello+|hey+|hey there|yo+|sup|wassup|whats ?up|what'?s up|hola|hlo|helo|namaste|namaskar|ram ram|jai shree krishna|good (morning|afternoon|evening|night)|kaise ho|kya haal( hai)?|help|start|menu|join .*)[\s!.?]*$/i;
const THANKS = /^(thanks?|thank you|thx|ty|ok+|okay|k|cool|nice|great|dhanyavaad|dhanyawad|shukriya|theek hai|accha|achha)[\s!.?]*$/i;

export const GREETING_REPLY =
  "Hi! 👋 Tell me about a civic problem near you: send a *photo*, a *voice note* or a few words (for example \"garbage pile near the bus stop\").\n\nनमस्ते! अपने आस-पास की समस्या बताइए: *फोटो*, *वॉइस नोट* या कुछ शब्द भेजें।";

/** Instant answer for greetings / "ok" / very short text, else null. */
export function smallTalk(text?: string): string | null {
  const t = (text ?? "").trim();
  if (!t) return null;
  if (GREETING.test(t)) return GREETING_REPLY;
  if (THANKS.test(t)) return "You're welcome! Send a photo, voice note or message whenever you see a problem. 🙏";
  if (t.replace(/[^\p{L}\p{N}]/gu, "").length < 3) return GREETING_REPLY;
  return null;
}

// ---- signing ----
const key = () => Buffer.from(hkdfSync("sha256", process.env.PHONE_HASH_SALT ?? "", "nagrik-triage-sign", "v1", 32));
const contentHash = (i: Input) =>
  createHash("sha256").update(`${i.text ?? ""}\u0000${i.image?.data ?? ""}\u0000${i.audio?.data ?? ""}`).digest("base64url");

export function signTriage(t: Triaged, input: Input): string {
  const body = Buffer.from(JSON.stringify({ t, h: contentHash(input), exp: Date.now() + 60 * 60 * 1000 })).toString("base64url");
  return `${body}.${createHmac("sha256", key()).update(body).digest("base64url")}`;
}

/** The triage, if the signature is ours, fresh, and for exactly this content. */
export function verifyTriage(signed: string | undefined, input: Input): Triaged | null {
  if (!signed) return null;
  const [body, mac] = signed.split(".");
  if (!body || !mac) return null;
  const want = createHmac("sha256", key()).update(body).digest("base64url");
  if (want.length !== mac.length || !timingSafeEqual(Buffer.from(want), Buffer.from(mac))) return null;
  try {
    const { t, h, exp } = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return exp > Date.now() && h === contentHash(input) ? (t as Triaged) : null;
  } catch {
    return null;
  }
}

// ---- the reply ----
const seen = (t: Triaged, photo: boolean) => (t.description_en ? `${photo ? "📷 In your photo I can see: " : "I understood: "}${t.description_en}` : `I understood: ${t.summary_en}`);

export async function understand(input: Input): Promise<Understood> {
  // A person at risk is 112's job; a hazard that needs fixing is filed as URGENT. The AI tells them apart.
  const risk = looksLikeEmergency(input.text);
  if (!input.image && !input.audio && !risk) {
    const st = smallTalk(input.text);
    if (st) return { kind: "smalltalk", reply: st };
  }
  let t;
  try { t = await triage(input); } catch (e) { if (risk) return { kind: "emergency", reply: EMERGENCY_REPLY }; throw e; }
  if (t.category === "emergency") return { kind: "emergency", reply: EMERGENCY_REPLY };
  if (t.category === "not_civic") {
    return { kind: "not_civic", reply: `${seen(t, !!input.image)}\n\nThat doesn't look like a civic problem, so I haven't filed anything. Send a photo, voice note or message about garbage, a pothole, a streetlight, a drain, a water leak or another public problem.` };
  }
  const info = CATEGORY_INFO[t.category];
  const urgent = risk || looksUrgent(input.text) || looksUrgent(t.transcript) || (t.severity === "high" && t.category === "dangerous_other");
  return {
    urgent,
    kind: "complaint",
    category: t.category,
    summary: t.summary_en,
    description: t.description_en || t.summary_en,
    reply: `${seen(t, !!input.image)}\n\nThis looks like: *${info?.label ?? t.category.replaceAll("_", " ")}*${info ? ` (${info.hi})` : ""}.${t.confidence < 0.7 ? "\nI'm not fully sure about the type. If it's wrong, send one more line saying what the problem is." : ""}${urgent ? `\n${URGENT_NOTE}` : ""}\nNow tell me *where* it is.`,
    signed: signTriage(t, input),
  };
}
