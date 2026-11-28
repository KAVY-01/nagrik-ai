import { citizenConfirm } from "@/lib/fixloop";

// POST { token, fixed: boolean }  → closes the complaint, or reopens it
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { token?: string; fixed?: boolean };
  if (!body.token || typeof body.fixed !== "boolean") return Response.json({ error: "token and fixed required" }, { status: 400 });
  const r = await citizenConfirm(id, body.fixed, { token: body.token });
  return Response.json(r, { status: r.ok ? 200 : r.error === "forbidden" ? 403 : 409 });
}
