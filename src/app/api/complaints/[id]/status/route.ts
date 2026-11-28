import { citizenStatus } from "@/lib/fixloop";

// GET /api/complaints/NGR-0012/status?token=…  (only the browser that filed it holds the token)
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const s = token ? await citizenStatus(id, token) : null;
  if (!s) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(s, { headers: { "Cache-Control": "no-store" } });
}
