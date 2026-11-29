// One place that decides which Gemini models to try, in what order, and for how long.
// Each model has its own free-tier limit, so more models = more free capacity and fewer failures.
// Tested 29 Nov 2026 with a photo, a Hindi voice note and the blur prompt (see PROGRESS.md).

/** Fast, cheap models first; slower "thinking" models last, only if time is left. */
const DEFAULT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.6-flash",
  "gemini-4-hydrogen",
  "gemini-3.8-flash",
  "gemini-3.7-flash",
  "gemini-3.5-flash",
];

export function geminiModels(): string[] {
  const main = process.env.GEMINI_MODEL?.trim();
  const extra = (process.env.GEMINI_FALLBACK_MODELS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  // The main model from env first, then the tested order above, then any extra env models.
  return [...new Set([...(main ? [main] : []), ...DEFAULT_MODELS, ...extra])];
}

// A model that just said "busy" or "rate limited" is skipped for a minute (per server instance),
// so the next complaint goes straight to a model that is free instead of waiting on a busy one.
const coolUntil = new Map<string, number>();
const COOL_MS = 60_000;

const isOurFault = (msg: string) => /\b(401|403)\b|API key/i.test(msg);
const isBusy = (msg: string) => /\b(429|503|500)\b|RESOURCE_EXHAUSTED|UNAVAILABLE|high demand|overloaded/i.test(msg);

/**
 * Try each model until one returns a valid answer.
 * budgetMs: total time allowed (keeps us inside the route's time limit).
 * perTryMs: longest wait for one model.
 */
export async function withGemini<T>(
  run: (model: string, signal: AbortSignal) => Promise<T>,
  opts: { budgetMs: number; perTryMs: number },
): Promise<{ value: T; model: string; errors: string[] }> {
  const deadline = Date.now() + opts.budgetMs;
  const all = geminiModels();
  const now = Date.now();
  const ready = all.filter((m) => (coolUntil.get(m) ?? 0) <= now);
  const order = ready.length ? [...ready, ...all.filter((m) => !ready.includes(m))] : all;
  const errors: string[] = [];

  for (const model of order) {
    const left = deadline - Date.now();
    if (left < 2500) { errors.push("out of time"); break; }
    try {
      const value = await run(model, AbortSignal.timeout(Math.min(opts.perTryMs, left)));
      coolUntil.delete(model);
      return { value, model, errors };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      errors.push(`${model}: ${msg.replace(/\s+/g, " ").slice(0, 160)}`);
      if (isOurFault(msg)) break; // wrong key: no model will work
      if (isBusy(msg) || /abort/i.test(msg)) coolUntil.set(model, Date.now() + COOL_MS);
    }
  }
  throw new Error(`All models failed. ${errors.join(" | ")}`);
}
