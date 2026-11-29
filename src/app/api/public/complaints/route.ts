import { sql } from "@/lib/db";

export type PublicComplaint = {
  public_id: string; category: string; severity: string; summary_en: string; summary_hi: string;
  lat: number; lng: number; ward_no: number | null; ward_name: string | null; department: string | null;
  status: string; upvotes: number; created_at: string; sla_due_at: string | null; overdue: boolean;
  has_photo: boolean; has_after: boolean; is_test: boolean; authority: string | null; urgent: boolean;
};

// Public, read-only. Only safe fields: no phone hash, no transcript, no internal IDs.
// Photos: only flags here; the blurred copy is served by /api/public/complaints/[id]/photo.
// Pins are rounded to 4 decimals (~11 m). Duplicates (parent_id set) and complaints without a location are hidden.
export async function GET(req: Request) {
  // Test-area complaints (Hyderabad, not IMC) are hidden unless ?test=1 is asked for explicitly.
  const withTest = new URL(req.url).searchParams.get("test") === "1";
  try {
    const rows = await sql()<PublicComplaint[]>`
      select c.public_id, c.category, c.severity, c.summary_en, c.summary_hi,
             round(c.lat::numeric, 4)::float8 as lat, round(c.lng::numeric, 4)::float8 as lng,
             c.ward_no, coalesce(w.ward_name, case when c.is_test then 'TEST · Hyderabad (not IMC)' end, nullif(concat_ws(', ', ev.payload->>'place', case when ev.payload->>'city' is distinct from ev.payload->>'place' then ev.payload->>'city' end), '')) as ward_name, c.department,
             coalesce(ev.payload->>'authority', case when c.ward_no is not null then 'Indore Municipal Corporation (IMC)' end) as authority,
             coalesce((ev.payload->>'urgent')::boolean, false) as urgent, c.is_test, c.status, c.upvotes, c.created_at, c.sla_due_at,
             (c.sla_due_at is not null and c.sla_due_at < now() and c.status in ('open','in_progress','needs_confirmation')) as overdue,
             exists (select 1 from media m where m.complaint_id = c.id and m.kind = 'before' and m.blurred_path is not null) as has_photo,
             (c.status in ('resolved_pending','closed') and exists (select 1 from media m where m.complaint_id = c.id and m.kind = 'after' and m.blurred_path is not null)) as has_after
      from complaints c left join wards w on w.ward_no = c.ward_no
      left join lateral (select e.payload from events e where e.complaint_id = c.id and e.payload ? 'authority'
                         order by e.created_at desc limit 1) ev on true
      where c.parent_id is null and c.lat is not null and (${withTest} or not c.is_test)
      order by c.created_at desc
      limit 2000`;
    return Response.json({ complaints: rows, generated_at: new Date().toISOString() });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Could not load complaints" }, { status: 500 });
  }
}
