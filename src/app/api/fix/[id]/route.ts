import { sql } from "@/lib/db";
import { fixKeyOk } from "@/lib/handoff";
import { submitFix } from "@/lib/fixloop";
import { readFixForm } from "@/lib/fixForm";

export const maxDuration = 60;

// The fix link sent with the complaint (from the citizen's WhatsApp) to whoever looks after the spot.
// ?k= is a per-complaint key; with it they can see the complaint and upload an after photo. No passcode.

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^NGR-\d+$/.test(id) || !fixKeyOk(id, new URL(req.url).searchParams.get("k"))) return Response.json({ error: "This link isn't valid." }, { status: 403 });
  const [c] = await sql()`
    select c.public_id, c.category, c.summary_en, c.summary_hi, c.status, c.department, c.created_at, c.sla_due_at,
           round(c.lat::numeric, 5)::float8 as lat, round(c.lng::numeric, 5)::float8 as lng,
           (select e.payload->>'authority' from events e where e.complaint_id = c.id and e.payload ? 'authority' order by e.created_at desc limit 1) as authority,
           (select e.payload->>'address' from events e where e.complaint_id = c.id and e.payload ? 'authority' order by e.created_at desc limit 1) as address,
           exists (select 1 from media m where m.complaint_id = c.id and m.kind = 'before' and m.blurred_path is not null) as has_photo
    from complaints c where c.public_id = ${id} and c.parent_id is null`;
  if (!c) return Response.json({ error: "Complaint not found" }, { status: 404 });
  return Response.json({ complaint: c });
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^NGR-\d+$/.test(id) || !fixKeyOk(id, new URL(req.url).searchParams.get("k"))) return Response.json({ error: "This link isn't valid." }, { status: 403 });
  try {
    const f = await readFixForm(await req.formData());
    if ("error" in f) return Response.json({ error: f.error }, { status: 400 });
    const out = await submitFix(id, f.photo, f.device, f.exif);
    return Response.json({ status: out.status, check: out.check, notified: out.notified });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 500 });
  }
}
