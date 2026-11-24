// Loads the 85 IMC wards into public.wards (idempotent). Run: npm run db:wards
import { readFileSync } from "node:fs";
import postgres from "postgres";

try { process.loadEnvFile(".env.local"); } catch { /* real env */ }
const url = process.env.SUPABASE_DB_URL;
if (!url) throw new Error("SUPABASE_DB_URL missing in .env.local");

type F = { properties: { ward_no: number; ward_name: string; ward_lgd_code: number }; geometry: unknown };
const fc = JSON.parse(readFileSync("src/data/wards_indore.geojson.json", "utf8")) as { features: F[] };
const sql = postgres(url, { prepare: false, max: 1 });

for (const f of fc.features) {
  const p = f.properties;
  await sql`
    insert into public.wards (ward_no, ward_name, lgd_code, geom)
    values (${p.ward_no}, ${p.ward_name}, ${p.ward_lgd_code},
            extensions.st_setsrid(extensions.st_geomfromgeojson(${JSON.stringify(f.geometry)}), 4326))
    on conflict (ward_no) do update set ward_name = excluded.ward_name, lgd_code = excluded.lgd_code, geom = excluded.geom`;
}
const [{ n }] = await sql`select count(*)::int as n from public.wards`;
console.log(`wards in DB: ${n} (expected 85)`);
await sql.end();
if (n !== 85) process.exit(1);
