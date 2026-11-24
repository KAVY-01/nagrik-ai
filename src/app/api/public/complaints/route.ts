import { sql } from "@/lib/db";

export type PublicComplaint = {
  public_id: string; category: string; severity: string; summary_en: string; summary_hi: string;
  lat: number; lng: number; ward_no: number | null; ward_name: string | null; department: string | null;
  status: string; upvotes: number; created_at: string; sla_due_at: string | null; overdue: boolean;
};

// Public, read-only. Only safe fields: no phone hash, no transcript, no media, no internal IDs.
// Pins are rounded to 4 decimals (~11 m). Duplicates (parent_id set) and complaints without a location are hidden.
export async function GET() {
  try {
    const rows = await sql()<PublicComplaint[]>`
      select c.public_id, c.category, c.severity, c.summary_en, c.summary_hi,
             round(c.lat::numeric, 4)::float8 as lat, round(c.lng::numeric, 4)::float8 as lng,
             c.ward_no, w.ward_name, c.department, c.status, c.upvotes, c.created_at, c.sla_due_at,
             (c.sla_due_at is not null and c.sla_due_at < now() and c.status in ('open','in_progress','needs_confirmation')) as overdue
      from complaints c left join wards w on w.ward_no = c.ward_no
      where c.parent_id is null and c.lat is not null
      order by c.created_at desc
      limit 2000`;
    return Response.json({ complaints: rows, generated_at: new Date().toISOString() });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Could not load complaints" }, { status: 500 });
  }
}
