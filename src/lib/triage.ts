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

// IMC department per category. SLA hours are OUR TARGETS (placeholders),
// not official IMC numbers: replace with sourced values before the pitch.
export const ROUTING: Record<Category, { department: string | null; slaHours: number | null }> = {
  garbage_dump: { department: "Health", slaHours: 24 },
  garbage_vehicle: { department: "Health", slaHours: 24 },
  dustbin_overflow: { department: "Health", slaHours: 24 },
  dead_animal: { department: "Health", slaHours: 12 },
  public_toilet: { department: "Health", slaHours: 48 },
  pothole_road: { department: "PWD", slaHours: 168 },
  streetlight: { department: "Electrical & Mechanical", slaHours: 72 },
  sewer_drainage: { department: "Water Work & Drainage", slaHours: 48 },
  water_leak: { department: "Water Work & Drainage", slaHours: 48 },
  dangerous_other: { department: "Housing & Environment", slaHours: 24 },
  not_civic: { department: null, slaHours: null },
  emergency: { department: null, slaHours: null },
};

export const TriageSchema = z.object({
  category: z.enum(CATEGORIES),
  confidence: z.number().min(0).max(1),
  severity: z.enum(["low", "medium", "high"]),
  summary_en: z.string(),
  summary_hi: z.string(),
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
    transcript: { type: ["string", "null"] },
    location_hint: { type: ["string", "null"] },
    contains_faces_or_plates: { type: "boolean" },
  },
  required: [
    "category", "confidence", "severity", "summary_en", "summary_hi",
    "transcript", "location_hint", "contains_faces_or_plates",
  ],
};

const PROMPT = `You triage civic complaints from citizens of Indore, India, for the Indore Municipal Corporation.
Input may be a photo, a Hindi/Hinglish/English voice note, and/or text. Pick exactly one category:
garbage_dump (pile of waste on open ground/roadside), garbage_vehicle (door-to-door collection vehicle missed/late),
dustbin_overflow (public bin full/overflowing), dead_animal, public_toilet (dirty/broken/locked),
pothole_road (pothole or damaged road), streetlight (not working/damaged), sewer_drainage (blocked/overflowing sewer or drain, open manhole),
water_leak (pipeline leak, no water supply, dirty water), dangerous_other (fallen tree, exposed wire, collapsing structure, other public hazard),
not_civic (unrelated, spam, selfie, private dispute), emergency (fire, accident, crime, medical — person at risk right now).
Rules: if anyone may be in immediate danger, choose emergency. If voice is given, put a verbatim transcript in "transcript" (else null).
"location_hint": any landmark/colony/street mentioned (else null). summary_en and summary_hi: one short sentence each.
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
