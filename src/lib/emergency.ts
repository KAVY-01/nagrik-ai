// Plain-code danger checks. Run alongside the AI; any one of them is enough.
// Deliberately over-sensitive: a false alarm costs one extra line, a miss could cost a life.

// A PERSON is at risk right now → "call 112". Never routed to a civic body as a normal complaint.
const PEOPLE_AT_RISK = [
  /\b(fire|accident|injur|bleed|unconscious|drown|murder|assault|robbery|kidnap|gas leak|heart attack|not breathing)/i,
  /\b(aag lagi|aag lag|chot|khoon|behosh|doob|gir gaya.*(aadmi|bachcha|insaan)|bachao)/i,
  /(आग|दुर्घटना|एक्सीडेंट|चोट|खून|बेहोश|डूब|हमला|लूट|बचाओ)/,
];
// A civic HAZARD that can hurt someone soon → filed as URGENT (and the citizen is told about 112).
const HAZARD = [
  /\b(electrocut|live wire|naked wire|exposed wire|hanging wire|spark|short circuit|open manhole|uncovered manhole|open drain|collaps|about to fall|leaning|fallen tree|tree fell|uprooted|flood|waterlogg|sinkhole|cave[ -]?in|transformer)/i,
  /\b(current lag|karant|khula (manhole|gutter|naala)|gir (sakta|jayega|raha)|ped gir|paani bhar|taar latak|taar toot)/i,
  /(करंट|तार|खुला मैनहोल|खुला गटर|गिर सकता|पेड़ गिर|पानी भर|ट्रांसफार्मर)/,
];
// The citizen says it's urgent.
const SAYS_URGENT = [
  /\b(urgent|emergency|asap|immediately|right now|dangerous|danger|risky)\b/i,
  /\b(turant|jaldi|abhi ke abhi|khatra|khatarnak)\b/i,
  /(तुरंत|जल्दी|खतरा|खतरनाक|आपात)/,
];

const any = (res: RegExp[], text?: string | null) => !!text && res.some((p) => p.test(text));

/** A person is at risk right now. */
export const looksLikeEmergency = (text?: string | null) => any(PEOPLE_AT_RISK, text);
/** Danger words, or the citizen asked for urgency. */
export const looksUrgent = (text?: string | null) => any(HAZARD, text) || any(SAYS_URGENT, text) || any(PEOPLE_AT_RISK, text);

export const EMERGENCY_REPLY =
  "🚨 This sounds like an emergency. Please call 112 right now (Police / Fire / Ambulance).\n🚨 यह आपातकाल लगता है। कृपया तुरंत 112 पर कॉल करें।";

/** Added to an urgent civic complaint. */
export const URGENT_NOTE = "🚨 Marked *URGENT*. If anyone is hurt or in danger right now, call *112* first.";
