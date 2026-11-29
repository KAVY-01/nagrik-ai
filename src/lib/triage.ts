import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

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

export async function triage(input: { text?: string; image?: MediaPart; audio?: MediaPart }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY missing (set it in .env.local)");
  const ai = new GoogleGenAI({ apiKey });

  const parts: Array<Record<string, unknown>> = [{ text: PROMPT }];
  if (input.text) parts.push({ text: `Citizen message: ${input.text}` });
  if (input.image) parts.push({ inlineData: input.image });
  if (input.audio) parts.push({ inlineData: input.audio });

  // Try the main model, then fallbacks, on overload/timeout/rate-limit/invalid output.
  const models = [
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    ...(process.env.GEMINI_FALLBACK_MODELS ?? "gemini-3.1-flash-lite,gemini-3.5-flash").split(",").map((s) => s.trim()).filter(Boolean),
  ];
  const errors: string[] = [];
  for (const model of models) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          responseMimeType: "application/json", responseJsonSchema, temperature: 0.1,
          abortSignal: AbortSignal.timeout(Number(process.env.GEMINI_TIMEOUT_MS ?? 15000)),
        },
      });
      const result = TriageSchema.parse(JSON.parse(res.text ?? "{}"));
      if (!input.audio) result.transcript = null; // transcripts only exist for voice notes
      return { ...result, ...ROUTING[result.category], model, fallback_errors: errors };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      errors.push(`${model}: ${msg.slice(0, 160)}`);
      if (/\b(400|401|403)\b|API key/i.test(msg)) break; // our fault: don't retry
    }
  }
  throw new Error(`All models failed → needs_review. ${errors.join(" | ")}`);
}
