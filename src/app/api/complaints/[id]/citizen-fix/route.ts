import { citizenFixPhoto } from "@/lib/fixloop";
import { readFixForm } from "@/lib/fixForm";
import { rateLimit } from "@/lib/ratelimit";

export const maxDuration = 60;

// POST multipart: token, photo, lat?, lng?, accuracy?, exif_*  → the citizen's own "it's fixed" photo, checked.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const wait = await rateLimit(req, "web-understand");
    if (wait) return Response.json({ error: `Too many tries. Please wait ${Math.ceil(wait / 60)} min.` }, { status: 429 });
    const form = await req.formData();
    const token = form.get("token");
    if (typeof token !== "string" || !token) return Response.json({ error: "token required" }, { status: 400 });
    const f = await readFixForm(form);
    if ("error" in f) return Response.json({ error: f.error }, { status: 400 });
    const r = await citizenFixPhoto(id, { token }, f.photo, f.device, f.exif);
    return Response.json(r, { status: r.ok ? 200 : r.error === "forbidden" ? 403 : 409 });
  } catch (e) {
    console.error(e);
    return Response.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 500 });
  }
}
