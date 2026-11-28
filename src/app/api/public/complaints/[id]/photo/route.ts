import { sql, storage } from "@/lib/db";

// Public photo: ONLY the blurred copy (faces + number plates hidden, EXIF stripped). No blurred copy → 404.
// ?kind=after shows the officer's fix photo, and only once the fix passed the check.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const kind = new URL(req.url).searchParams.get("kind") === "after" ? "after" : "before";
  if (!/^NGR-\d+$/.test(id)) return new Response("Not found", { status: 404 });
  const db = sql();
  const [m] = await db`
    select m.blurred_path from media m join complaints c on c.id = m.complaint_id
    where c.public_id = ${id} and c.parent_id is null and m.kind = ${kind} and m.blurred_path is not null
      and (${kind} = 'before' or c.status in ('resolved_pending','closed'))
    order by m.created_at ${kind === "after" ? db`desc` : db`asc`} limit 1`;
  if (!m) return new Response("Not found", { status: 404 });
  const { data } = await storage().createSignedUrl(m.blurred_path, 60 * 10);
  if (!data?.signedUrl) return new Response("Not found", { status: 404 });
  return Response.redirect(data.signedUrl, 302);
}
