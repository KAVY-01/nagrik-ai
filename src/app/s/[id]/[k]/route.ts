import { sql } from "@/lib/db";
import { authorityMessage, fixKeyOk, waShare } from "@/lib/handoff";
import { channelsFor } from "@/data/authorities";
import type { Area, Level } from "@/lib/place";

// Short link for the WhatsApp receipt: /s/NGR-0021/<key> → opens WhatsApp with the ready message for the authority.
// The key is the complaint's fix key, so only the citizen who got the receipt can open it.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string; k: string }> }) {
  const { id, k } = await ctx.params;
  if (!/^NGR-\d+$/.test(id) || !fixKeyOk(id, k)) return new Response("This link isn't valid.", { status: 403 });
  const db = sql();
  const [c] = await db`
    select c.id, c.public_id, c.category, c.summary_en, c.department, c.lat, c.lng, c.created_at, c.sla_due_at, c.ward_no, c.is_test,
           (select e.payload from events e where e.complaint_id = c.id and e.payload ? 'authority' order by e.created_at desc limit 1) as area,
           exists (select 1 from media m where m.complaint_id = c.id and m.kind = 'before' and m.blurred_path is not null) as has_photo
    from complaints c where c.public_id = ${id} and c.parent_id is null`;
  if (!c || c.lat == null || c.is_test) return new Response("Not found", { status: 404 });
  const p = (c.area ?? {}) as Record<string, string | boolean | null>;
  const level = ((p.level as Level) ?? (c.ward_no ? "imc" : "city"));
  const area: Area = {
    level, authority: (p.authority as string) ?? "the municipal body", escalation: (p.escalation as string) ?? null,
    imc: level === "imc", test: false, wardNo: c.ward_no, wardName: (p.place as string) ?? null, city: (p.city as string) ?? null,
    district: (p.district as string) ?? null, state: (p.state as string) ?? null, address: (p.address as string) ?? null,
    channels: channelsFor({ level, city: (p.city as string) ?? null, state: (p.state as string) ?? null }),
  };
  const text = authorityMessage({ publicId: c.public_id, category: c.category, summary: c.summary_en, area, department: c.department,
    lat: c.lat, lng: c.lng, filedAt: c.created_at, due: c.sla_due_at, hasPhoto: c.has_photo, urgent: p.urgent === true });
  const wa = area.channels.find((x) => x.kind === "whatsapp");
  return Response.redirect(waShare(text, wa?.value), 302);
}
