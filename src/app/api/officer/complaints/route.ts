import { listForOfficer } from "@/lib/fixloop";
import { officerOk } from "@/lib/secure";

// GET /api/officer/complaints?department=PWD&status=open|flagged|done   (header x-officer-pass)
export async function GET(req: Request) {
  if (!officerOk(req)) return Response.json({ error: "Wrong passcode" }, { status: 401 });
  const u = new URL(req.url);
  try {
    const complaints = await listForOfficer({ department: u.searchParams.get("department") ?? undefined, status: u.searchParams.get("status") ?? "open" });
    return Response.json({ complaints });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Could not load complaints" }, { status: 500 });
  }
}
