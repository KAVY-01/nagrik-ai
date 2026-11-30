import { adminOk } from "@/lib/secure";
import { sql, storage } from "@/lib/db";

// DELETE /api/officer/complaints/NGR-0012 — permanently removes a complaint, the repeat reports merged into it,
// their events and their photos. Admin passcode only (header x-admin-pass), never the public officer passcode.
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!adminOk(req)) return Response.json({ error: "Wrong admin passcode" }, { status: 401 });
  const { id } = await ctx.params;
  if (!/^NGR-\d+$/.test(id)) return Response.json({ error: "Bad id" }, { status: 400 });
  try {
    const db = sql();
    const [c] = await db`select id from complaints where public_id = ${id}`;
    if (!c) return Response.json({ error: "Not found" }, { status: 404 });
    const kids = await db`select id, public_id from complaints where parent_id = ${c.id}`;
    const ids = [c.id, ...kids.map((k) => k.id)];
    const media = await db`select storage_path, blurred_path from media where complaint_id in ${db(ids)}`;
    const paths = media.flatMap((m) => [m.storage_path, m.blurred_path]).filter(Boolean) as string[];
    if (paths.length) await storage().remove(paths);
    if (kids.length) await db`delete from complaints where parent_id = ${c.id}`;
    await db`delete from complaints where id = ${c.id}`;
    return Response.json({ ok: true, deleted: [id, ...kids.map((k) => k.public_id)], photos: paths.length });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Delete failed" }, { status: 500 });
  }
}
