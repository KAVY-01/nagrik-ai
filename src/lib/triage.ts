import { GoogleGenAI } from "@google/genai";
import { withGemini } from "./gemini";
import { z } from "zod";
import sampleTriage from "@/data/sample-triage.json";

export const CATEGORIES = [
  "garbage_dump",
  "garbage_vehicle",
  "dustbin_overflow",
  "dead_animal",
  "public_toilet",
  "pothole_road",
  "streetlight",
  "sewer_drainage",
  "water_leak",
  "dangerous_other",
  "not_civic",
  "emergency",
] as const;
export type Category = (typeof CATEGORIES)[number];

// IMC department per category, using IMC's own department names
// (imcindore.mp.gov.in/contact#hodTab, read 27 Nov 2026). The target is IMC's published 311 SLA:
// "The Service-level-agreement (SLA) time-line for complaint redressal is 24 hours."
// (smartcityindore.org/311-app, read 27 Nov 2026). Applied to every civic category.
// Ward-to-zone mapping (IMC has 22 zones) is not published, so zone stays empty.
export const IMC_SLA_HOURS = 24;
export const ROUTING: Record<Category, { department: string | null; slaHours: number | null }> = {
  garbage_dump: { department: "Health (Swachh Bharat Mission)", slaHours: IMC_SLA_HOURS },
  garbage_vehicle: { department: "Health (Swachh Bharat Mission)", slaHours: IMC_SLA_HOURS },
  dustbin_overflow: { department: "Health (Swachh Bharat Mission)", slaHours: IMC_SLA_HOURS },
  dead_animal: { department: "Health", slaHours: IMC_SLA_HOURS },
  public_toilet: { department: "Swachh Bharat Mission (CT/PT)", slaHours: IMC_SLA_HOURS },
  pothole_road: { department: "PWD", slaHours: IMC_SLA_HOURS },
  streetlight: { department: "Electricity & Mechanical", slaHours: IMC_SLA_HOURS },
  sewer_drainage: { department: "Water Works & Drainage", slaHours: IMC_SLA_HOURS },
  water_leak: { department: "Water Works & Drainage", slaHours: IMC_SLA_HOURS },
  dangerous_other: { department: "Zonal Office", slaHours: IMC_SLA_HOURS },
  not_civic: { department: null, slaHours: null },
  emergency: { department: null, slaHours: null },
};

// Outside Indore we don't know each city's department names or deadlines, so we name the kind of
// department in plain words and set no target time (nothing published that we can cite).
export const GENERIC_DEPARTMENT: Record<Category, string | null> = {
  garbage_dump: "Solid waste / sanitation", garbage_vehicle: "Solid waste / sanitation", dustbin_overflow: "Solid waste / sanitation",
  dead_animal: "Public health / sanitation", public_toilet: "Sanitation (public toilets)", pothole_road: "Roads / public works",
  streetlight: "Street lighting / electrical", sewer_drainage: "Water supply & sewerage", water_leak: "Water supply & sewerage",
  dangerous_other: "Ward / zonal office", not_civic: null, emergency: null,
};

export const TriageSchema = z.object({
  category: z.enum(CATEGORIES),
  confidence: z.number().min(0).max(1),
  severity: z.enum(["low", "medium", "high"]),
  summary_en: z.string(),
  summary_hi: z.string(),
  description_en: z.string().default(""),
  transcript: z.string().nullable(),
  location_hint: z.string().nullable(),
  contains_faces_or_plates: z.boolean(),
});
export type Triage = z.infer<typeof TriageSchema>;

const responseJsonSchema = {
  type: "object",
  properties: {
    category: { type: "string", enum: [...CATEGORIES] },
    confidence: { type: "number" },
    severity: { type: "string", enum: ["low", "medium", "high"] },
    summary_en: { type: "string" },
    summary_hi: { type: "string" },
    description_en: { type: "string" },
    transcript: { type: ["string", "null"] },
    location_hint: { type: ["string", "null"] },
    contains_faces_or_plates: { type: "boolean" },
  },
  required: [
    "category", "confidence", "severity", "summary_en", "summary_hi", "description_en",
    "transcript", "location_hint", "contains_faces_or_plates",
  ],
};

const PROMPT = `You triage civic complaints from citizens anywhere in India for their municipal body (first city: Indore).
Input may be a photo, a Hindi/Hinglish/English voice note, and/or text. Pick exactly one category:
garbage_dump (pile of waste on open ground/roadside), garbage_vehicle (door-to-door collection vehicle missed/late),
dustbin_overflow (public bin full/overflowing), dead_animal, public_toilet (dirty/broken/locked),
pothole_road (pothole or damaged road), streetlight (not working/damaged), sewer_drainage (blocked/overflowing sewer or drain, open manhole),
water_leak (pipeline leak, no water supply, dirty water), dangerous_other (fallen tree, exposed wire, collapsing structure, other public hazard),
not_civic (unrelated, spam, selfie, private dispute), emergency (fire, accident, crime, medical — person at risk right now).
Rules: if anyone may be in immediate danger, choose emergency. If voice is given, put a verbatim transcript in "transcript" (else null).
"location_hint": any landmark/colony/street mentioned (else null). summary_en and summary_hi: one short sentence each, stating the problem itself (not "The citizen reports...").
description_en: 1–2 plain sentences saying what you actually see in the photo (the scene, objects, their condition, how big/bad it looks),
or without a photo, the problem the person described, stated plainly (e.g. "A large pothole near the bus stop; two bikes slipped on it today."). Never start with "The citizen reports" or "The user says". Always describe, even when it is not a civic problem (e.g. "A selfie of a man indoors.").
Greetings, chit-chat, jokes or random words with no problem described are not_civic.
confidence: 0–1, be honest. contains_faces_or_plates: true if the photo shows identifiable faces or vehicle number plates.`;

export type MediaPart = { mimeType: string; data: string }; // base64

// ---- reliability for text messages ----
// 1. Same text seen before (e.g. the example buttons judges tap) → the AI's earlier answer, instantly, no quota used.
//    The three web-chat examples are pre-filled from a real AI answer (src/data/sample-triage.json).
// 2. Every AI model busy or out of free quota → sort the text by keywords so the complaint is still filed,
//    with low confidence so the bot says it isn't fully sure (never for photos or voice: those need the AI).
type Cached = Omit<Triage, never> & { model: string };
const norm = (t: string) => t.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const textCache = new Map<string, { at: number; v: Cached }>(
  Object.entries(sampleTriage as Record<string, Cached>).map(([k, v]) => [norm(k), { at: Number.MAX_SAFE_INTEGER, v }]),
);
const CACHE_MS = 24 * 3600_000;
const KEYWORDS: Array<[Category, RegExp]> = [
  ["garbage_vehicle", /garbage (van|truck|vehicle|gaadi)|kachra gaa?di|कचरा गाड़ी|gaadi nahi aayi/i],
  ["dustbin_overflow", /dust ?bin|bin (is )?(full|overflow)|कूड़ेदान|kudedan/i],
  ["dead_animal", /dead (dog|cow|cat|animal|pig|buffalo)|mara hua|mari hui|मरा|मृत/i],
  ["public_toilet", /toilet|urinal|shauchalay|शौचालय|पेशाबघर/i],
  ["sewer_drainage", /drain|nali|naala|nala\b|gutter|sewer|manhole|नाली|नाला|सीवर|गटर/i],
  ["water_leak", /water|paani|pani\b|pipe ?line|leak|पानी|पाइप/i],
  ["streetlight", /street ?light|light (band|nahi|not working|off)|lamp|बत्ती|लाइट/i],
  ["pothole_road", /pot ?hole|gaddh?a|gadd?ha|गड्ढा|road (broken|damaged)|sadak|सड़क/i],
  ["dangerous_other", /wire|tree (fell|fallen)|ped gir|collapse|khatra|खतरा|तार/i],
  ["garbage_dump", /kach(a)?ra|garbage|trash|waste|rubbish|dump|kooda|kuda|gandagi|कचरा|कूड़ा|गंदगी/i],
];
function keywordTriage(text: string): Cached | null {
  const hit = KEYWORDS.find(([, re]) => re.test(text));
  if (!hit) return null;
  const line = text.trim().replace(/\s+/g, " ").slice(0, 200);
  return { category: hit[0], confidence: 0.55, severity: "medium", summary_en: line, summary_hi: line, description_en: line,
    transcript: null, location_hint: null, contains_faces_or_plates: false, model: "keywords" };
}

export async function triage(input: { text?: string; image?: MediaPart; audio?: MediaPart }) {
  const textOnly = !!input.text && !input.image && !input.audio;
  const key = textOnly ? norm(input.text!) : "";
  const hit = textOnly ? textCache.get(key) : undefined;
  if (hit && Date.now() - hit.at < CACHE_MS) return { ...hit.v, ...ROUTING[hit.v.category], fallback_errors: [] as string[] };
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY missing (set it in .env.local)");
  const ai = new GoogleGenAI({ apiKey });

  const parts: Array<Record<string, unknown>> = [{ text: PROMPT }];
  if (input.text) parts.push({ text: `Citizen message: ${input.text}` });
  if (input.image) parts.push({ inlineData: input.image });
  if (input.audio) parts.push({ inlineData: input.audio });

  // Try each model in turn (see gemini.ts) on overload/timeout/rate-limit/invalid output.
  try {
    const { value: result, model, errors } = await withGemini(async (model, abortSignal, extra) => {
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: { responseMimeType: "application/json", responseJsonSchema, temperature: 0.1, abortSignal, ...extra },
      });
      return TriageSchema.parse(JSON.parse(res.text ?? "{}"));
    }, { budgetMs: Number(process.env.GEMINI_BUDGET_MS ?? 24000), hedgeMs: Number(process.env.GEMINI_HEDGE_MS ?? (textOnly ? 2000 : 3500)) }); // text answers in ~1 s; photos/voice ~2–3 s
    if (!input.audio) result.transcript = null; // transcripts only exist for voice notes
    if (textOnly) { if (textCache.size > 500) textCache.clear(); textCache.set(key, { at: Date.now(), v: { ...result, model } }); }
    return { ...result, ...ROUTING[result.category], model, fallback_errors: errors };
  } catch (e) {
    const kw = textOnly ? keywordTriage(input.text!) : null;
    if (kw) return { ...kw, ...ROUTING[kw.category], fallback_errors: [String(e).slice(0, 200)] };
    throw new Error(`→ needs_review. ${e instanceof Error ? e.message : String(e)}`);
  }
}
