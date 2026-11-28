import { createHash } from "node:crypto";
import { sql } from "./db";

// Web form only (WhatsApp is already limited by Meta). Each filing costs AI calls, so cap it per IP.
const LIMITS = [{ minutes: 10, max: 6 }, { minutes: 24 * 60, max: 30 }];
// Reading a chat message (before filing) is cheaper and happens a few times per complaint.
const BUCKET_LIMITS: Record<string, typeof LIMITS> = { "web-understand": [{ minutes: 10, max: 20 }, { minutes: 24 * 60, max: 120 }] };

function clientKey(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(`${process.env.PHONE_HASH_SALT ?? ""}:ip:${ip}`).digest("hex").slice(0, 32);
}

/** Records a hit and returns seconds to wait if over the limit, else 0. */
export async function rateLimit(req: Request, bucket: string): Promise<number> {
  const db = sql();
  const limits = BUCKET_LIMITS[bucket] ?? LIMITS;
  const key = `${bucket}:${clientKey(req)}`;
  const [r] = await db`
    select count(*) filter (where at > now() - interval '10 minutes')::int as short,
           count(*)::int as day,
           extract(epoch from (min(at) filter (where at > now() - interval '10 minutes') + interval '10 minutes' - now()))::int as wait_short
    from rate_hits where key = ${key} and at > now() - interval '1 day'`;
  if (r.short >= limits[0].max) return Math.max(30, r.wait_short ?? 600);
  if (r.day >= limits[1].max) return 3600;
  await db`insert into rate_hits (key) values (${key})`;
  if (Math.random() < 0.02) await db`delete from rate_hits where at < now() - interval '2 days'`;
  return 0;
}
