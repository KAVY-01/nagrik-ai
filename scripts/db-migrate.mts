// Applies supabase/migrations/*.sql in order, once each. Run: npm run db:migrate
import { readdirSync, readFileSync } from "node:fs";
import postgres from "postgres";

try { process.loadEnvFile(".env.local"); } catch { /* real env */ }
const url = process.env.SUPABASE_DB_URL;
if (!url) throw new Error("SUPABASE_DB_URL missing in .env.local");

const sql = postgres(url, { prepare: false, max: 1 });
await sql`create table if not exists public._migrations (name text primary key, applied_at timestamptz default now())`;
await sql`alter table public._migrations enable row level security`;
const done = new Set((await sql`select name from public._migrations`).map((r) => r.name as string));

for (const f of readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort()) {
  if (done.has(f)) { console.log(`· ${f} (already applied)`); continue; }
  const body = readFileSync(`supabase/migrations/${f}`, "utf8");
  await sql.begin(async (tx) => {
    await tx.unsafe(body);
    await tx`insert into public._migrations (name) values (${f})`;
  });
  console.log(`✅ ${f}`);
}
await sql.end();
