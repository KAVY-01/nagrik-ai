// Smoke test for ward lookup. Run: npx tsx scripts/ward-check.mts
// Landmark coordinates are approximate. Check printed wards against the official IMC ward map before trusting them.
import { findWard, WARD_COUNT } from "../src/lib/ward";
const pts: Array<[string, number, number, boolean]> = [
  ["Rajwada", 22.7186, 75.8551, true],
  ["Vijay Nagar square", 22.7533, 75.8937, true],
  ["Palasia square", 22.7244, 75.8869, true],
  ["Bhopal (outside)", 23.2599, 77.4126, false],
  ["Middle of nowhere near Indore bbox edge", 22.63, 75.98, false],
];
console.log("wards loaded:", WARD_COUNT);
let fail = 0;
for (const [name, lat, lng, expectInside] of pts) {
  const w = findWard(lat, lng);
  const ok = !!w === expectInside;
  if (!ok) fail++;
  console.log(`${ok ? "✅" : "❌"} ${name}: ${w ? `ward ${w.ward_no} ${w.ward_name}` : "outside IMC"}`);
}
process.exit(fail ? 1 : 0);
