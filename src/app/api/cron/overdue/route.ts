import { nudgeOverdue } from "@/lib/fixloop";

export const maxDuration = 60;

// Vercel Cron (vercel.json, daily). With CRON_SECRET set in Vercel, only Vercel's scheduler can call it.
// Without it, only requests with Vercel's cron user agent run (harmless anyway: each complaint is nudged once).
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const ok = secret ? req.headers.get("authorization") === `Bearer ${secret}` : (req.headers.get("user-agent") ?? "").startsWith("vercel-cron");
  if (!ok) return Response.json({ error: "forbidden" }, { status: 401 });
  try {
    return Response.json(await nudgeOverdue());
  } catch (e) {
    console.error(e);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
