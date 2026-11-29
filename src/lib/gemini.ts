// One place that decides which Gemini model answers, so people get a fast answer and (almost) never an error.
//
// How it works:
// 1. Fast pool first: the two Flash-Lite models (≈1.5 s, 15 requests/min and 500/day each on the free tier).
//    Within the pool, the one that has been quicker lately goes first.
// 2. Racing ("hedging"): if the first model hasn't answered within `hedgeMs`, the next model starts too.
//    The first valid answer wins and the others are cancelled. A slow model can no longer make people wait 20 s.
// 3. An error (busy, rate-limited, bad output) starts the next model at once.
// 4. Pacing: we count our own requests per model per minute and skip a model before Google says "too many".
//    "Busy" → skipped for 1 min. Daily limit used up → skipped until Google's daily reset.
// 5. Backup pool (5 requests/min, 20/day each): only when both Flash-Lites are busy. Run with minimal thinking (≈2 s).
//
// Limits and timings measured on 29 Nov 2026 (AI Studio → Rate limit; see docs/team/PROGRESS.md).

type Model = { id: string; rpm: number; fast: boolean; thinking?: "minimal" };

const MODELS: Model[] = [
  { id: "gemini-3.5-flash-lite", rpm: 15, fast: true },
  { id: "gemini-3.1-flash-lite", rpm: 15, fast: true },
  { id: "gemini-3.6-flash", rpm: 5, fast: false, thinking: "minimal" },
  { id: "gemini-4-hydrogen", rpm: 5, fast: false, thinking: "minimal" },
  { id: "gemini-3.8-flash", rpm: 5, fast: false, thinking: "minimal" },
  { id: "gemini-3.7-flash", rpm: 5, fast: false, thinking: "minimal" },
  { id: "gemini-3.5-flash", rpm: 5, fast: false, thinking: "minimal" },
];

// ---- per-server-instance health (resets when Vercel starts a new instance; that's fine) ----
const coolUntil = new Map<string, number>();
const sent = new Map<string, number[]>(); // request start times in the last minute
const avgMs = new Map<string, number>([["gemini-3.5-flash-lite", 1500], ["gemini-3.1-flash-lite", 2500]]);
const noThinkingCfg = new Set<string>(); // models that rejected the thinking setting

const nextDailyReset = () => { // Google resets daily limits at midnight Pacific (≈ 08:00 UTC)
  const d = new Date(); d.setUTCHours(8, 0, 0, 0);
  if (d.getTime() <= Date.now()) d.setUTCDate(d.getUTCDate() + 1);
  return d.getTime();
};
const recent = (id: string) => (sent.get(id) ?? []).filter((t) => t > Date.now() - 60_000);
const available = (m: Model) => (coolUntil.get(m.id) ?? 0) <= Date.now() && recent(m.id).length < m.rpm;

function plan(prefer?: string): Model[] {
  const extra = (process.env.GEMINI_FALLBACK_MODELS ?? "").split(",").map((s) => s.trim()).filter((s) => s && !MODELS.some((m) => m.id === s));
  const all = [...MODELS, ...extra.map((id) => ({ id, rpm: 5, fast: false }))];
  const fast = all.filter((m) => m.fast).sort((a, b) => (avgMs.get(a.id) ?? 3000) - (avgMs.get(b.id) ?? 3000));
  if (prefer) fast.sort((a, b) => Number(b.id === prefer) - Number(a.id === prefer));
  const ordered = [...fast, ...all.filter((m) => !m.fast)];
  const ok = ordered.filter(available);
  // If everything is cooling down, still try (a cool-down is a guess, not a fact).
  return ok.length ? ok : ordered.filter((m) => (coolUntil.get(m.id) ?? 0) < nextDailyReset() - 1);
}

/** Kept for scripts and logs: the order models would be tried in right now. */
export const geminiModels = () => plan().map((m) => m.id);

const isOurFault = (msg: string) => /\b(401|403)\b|API key/i.test(msg);
const isDaily = (msg: string) => /PerDay|per day|daily/i.test(msg);
const isBusy = (msg: string) => /\b(429|500|503|504)\b|RESOURCE_EXHAUSTED|UNAVAILABLE|high demand|overloaded|abort/i.test(msg);

export type GeminiRun<T> = (model: string, signal: AbortSignal, extraConfig: Record<string, unknown>) => Promise<T>;

/**
 * Get one valid answer as fast as possible.
 * budgetMs: hard limit for everything (keeps us inside the route's time limit).
 * hedgeMs: how long to wait for one model before starting the next one alongside it.
 * prefer: start with this fast model (spreads load, e.g. the blur call uses the other Flash-Lite).
 */
export async function withGemini<T>(
  run: GeminiRun<T>,
  opts: { budgetMs: number; hedgeMs: number; maxParallel?: number; prefer?: string },
): Promise<{ value: T; model: string; errors: string[] }> {
  const deadline = Date.now() + opts.budgetMs;
  const maxParallel = opts.maxParallel ?? 3;
  const errors: string[] = [];
  const tried = new Set<string>();

  for (let round = 0; round < 2; round++) {
    const queue = plan(opts.prefer).filter((m) => !tried.has(m.id));
    if (!queue.length) break;
    const result = await new Promise<{ value: T; model: string } | null>((resolve) => {
      const live = new Map<string, AbortController>();
      let done = false, timer: ReturnType<typeof setTimeout> | undefined;
      const finish = (r: { value: T; model: string } | null) => {
        if (done) return; done = true; clearTimeout(timer);
        for (const c of live.values()) c.abort();
        resolve(r);
      };
      const launch = () => {
        clearTimeout(timer);
        if (done) return;
        const left = deadline - Date.now();
        if (left < 1500 || !queue.length || live.size >= maxParallel) {
          if (!live.size) finish(null);
          return;
        }
        const m = queue.shift()!;
        tried.add(m.id);
        const ctrl = new AbortController();
        live.set(m.id, ctrl);
        const stop = setTimeout(() => ctrl.abort(), left);
        sent.set(m.id, [...recent(m.id), Date.now()]);
        const t0 = Date.now();
        const attempt = async (): Promise<T> => {
          const cfg = m.thinking && !noThinkingCfg.has(m.id) ? { thinkingConfig: { thinkingLevel: m.thinking } } : {};
          try { return await run(m.id, ctrl.signal, cfg); }
          catch (e) { // a model that doesn't accept the thinking setting: try once more without it
            const msg = e instanceof Error ? e.message : String(e);
            if (Object.keys(cfg).length && /\b400\b/.test(msg) && /think/i.test(msg)) { noThinkingCfg.add(m.id); return run(m.id, ctrl.signal, {}); }
            throw e;
          }
        };
        attempt().then((value) => {
          avgMs.set(m.id, 0.7 * (avgMs.get(m.id) ?? 3000) + 0.3 * (Date.now() - t0));
          coolUntil.delete(m.id);
          finish({ value, model: m.id });
        }).catch((e) => {
          const msg = e instanceof Error ? e.message : String(e);
          if (done && /abort/i.test(msg)) return; // cancelled because another model won
          errors.push(`${m.id}: ${msg.replace(/\s+/g, " ").slice(0, 160)}`);
          if (isOurFault(msg)) { queue.length = 0; live.delete(m.id); if (!live.size) finish(null); return; }
          if (isDaily(msg)) coolUntil.set(m.id, nextDailyReset());
          else if (isBusy(msg)) { coolUntil.set(m.id, Date.now() + 60_000); avgMs.set(m.id, (avgMs.get(m.id) ?? 3000) + 2000); }
          live.delete(m.id);
          launch(); // an error starts the next model at once
          if (!live.size && !queue.length) finish(null);
        }).finally(() => clearTimeout(stop));
        timer = setTimeout(launch, opts.hedgeMs); // still waiting after hedgeMs → start the next one too
      };
      launch();
    });
    if (result) return { ...result, errors };
    if (errors.some((e) => isOurFault(e)) || deadline - Date.now() < 4000) break;
    await new Promise((r) => setTimeout(r, 800)); // everything failed fast (busy): one short pause, then one more round
    tried.clear();
  }
  throw new Error(`All models failed. ${errors.join(" | ")}`);
}
