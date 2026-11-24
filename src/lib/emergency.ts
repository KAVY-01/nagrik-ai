// Deterministic emergency pre-check. Runs alongside the AI: if EITHER says emergency → tell the citizen to call 112.
// Deliberately over-sensitive: a false alarm costs one extra message, a miss could cost a life.
const PATTERNS = [
  /\b(fire|accident|injur|bleed|unconscious|electrocut|drown|collaps|murder|assault|robbery|kidnap)/i,
  /\b(aag|accident|chot|khoon|behosh|karant|current lag|doob|gir gaya.*(aadmi|bachcha|insaan))/i,
  /(आग|दुर्घटना|एक्सीडेंट|चोट|खून|बेहोश|करंट|डूब|हमला|लूट)/,
];
export function looksLikeEmergency(text?: string | null): boolean {
  if (!text) return false;
  return PATTERNS.some((p) => p.test(text));
}
export const EMERGENCY_REPLY =
  "🚨 This sounds like an emergency. Please call 112 right now (Police / Fire / Ambulance).\n🚨 यह आपातकाल लगता है। कृपया तुरंत 112 पर कॉल करें।";
