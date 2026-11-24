/**
 * Triage eval. Run: npm run eval
 * - eval/cases.json: text / audio / image cases with an expected category
 * - eval/photos/<category>/*.jpg|png|webp: real photos, folder name = correct label
 * Prints per-case results and overall accuracy. Writes eval/results-<date>.json.
 * Only quote accuracy numbers from these result files (with date + sample size).
 */
import { readFileSync, readdirSync, existsSync, writeFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { triage, CATEGORIES, type MediaPart } from "../src/lib/triage";

try { process.loadEnvFile(".env.local"); } catch { /* use real env */ }

const EVAL = "eval";
const MIME: Record<string, string> = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
  ".aiff": "audio/aiff", ".wav": "audio/wav", ".mp3": "audio/mp3", ".ogg": "audio/ogg",
  ".m4a": "audio/aac", ".aac": "audio/aac", ".flac": "audio/flac",
};
const part = (p: string): MediaPart => ({
  mimeType: MIME[extname(p).toLowerCase()] ?? "application/octet-stream",
  data: readFileSync(p).toString("base64"),
});

type Case = { id: string; text?: string; audio?: string; image?: string; expected: string; note?: string };
const cases: Case[] = JSON.parse(readFileSync(join(EVAL, "cases.json"), "utf8"));

const photoDir = join(EVAL, "photos");
if (existsSync(photoDir)) {
  for (const cat of readdirSync(photoDir)) {
    const dir = join(photoDir, cat);
    if (!statSync(dir).isDirectory()) continue;
    if (!(CATEGORIES as readonly string[]).includes(cat)) {
      console.warn(`⚠ skipping folder "${cat}": not a valid category`);
      continue;
    }
    for (const f of readdirSync(dir)) {
      if (MIME[extname(f).toLowerCase()]?.startsWith("image/")) {
        cases.push({ id: `photo:${cat}/${f}`, image: join("photos", cat, f), expected: cat });
      }
    }
  }
}

const only = process.argv[2]; // optional filter: npm run eval -- photo
const run = only ? cases.filter((c) => c.id.includes(only)) : cases;
const delayMs = Number(process.env.EVAL_DELAY_MS ?? 4000); // stay under free-tier RPM

const results: Array<Record<string, unknown>> = [];
let correct = 0;
for (const [i, c] of run.entries()) {
  const t0 = Date.now();
  try {
    const r = await triage({
      text: c.text,
      audio: c.audio ? part(join(EVAL, c.audio)) : undefined,
      image: c.image ? part(join(EVAL, c.image)) : undefined,
    });
    const ok = r.category === c.expected;
    if (ok) correct++;
    console.log(`${ok ? "✅" : "❌"} ${c.id}  →  ${r.category} (${r.confidence.toFixed(2)}) [${r.model}]${ok ? "" : `  expected ${c.expected}`}  ${Date.now() - t0}ms`);
    if (r.transcript) console.log(`     transcript: ${r.transcript}`);
    results.push({ ...c, got: r.category, ok, result: r, ms: Date.now() - t0 });
  } catch (e) {
    console.log(`💥 ${c.id}  error: ${e instanceof Error ? e.message : e}`);
    results.push({ ...c, ok: false, error: String(e) });
  }
  if (i < run.length - 1) await new Promise((r) => setTimeout(r, delayMs));
}

const used = [...new Set(results.map((r) => (r.result as { model?: string } | undefined)?.model).filter(Boolean))];
const model = used.join(", ") || "none";
console.log(`\n${correct}/${run.length} correct (${((100 * correct) / Math.max(run.length, 1)).toFixed(0)}%) · answered by: ${model}`);
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
writeFileSync(join(EVAL, `results-${stamp}.json`), JSON.stringify({ model, date: new Date().toISOString(), correct, total: run.length, results }, null, 2));
