"use client";
import { useEffect, useRef, useState } from "react";
import { CATEGORY_INFO } from "@/lib/categories";
import { buildFixForm } from "@/lib/fixFormClient";
import type { FixCheck } from "@/lib/fixcheck";

type C = { public_id: string; category: string; summary_en: string; summary_hi: string; status: string; department: string | null;
  created_at: string; sla_due_at: string | null; lat: number; lng: number; authority: string | null; address: string | null; has_photo: boolean };

const when = (d: string | null) => d ? new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—";

/** For whoever fixes the problem: see the complaint, go to the spot, upload a photo. The bot checks it. */
export default function FixUpload() {
  const id = typeof window !== "undefined" ? decodeURIComponent(location.pathname.split("/").pop() ?? "") : "";
  const k = typeof window !== "undefined" ? new URLSearchParams(location.search).get("k") ?? "" : "";
  const [c, setC] = useState<C | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ status: string; check: FixCheck } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/fix/${id}?k=${encodeURIComponent(k)}`, { cache: "no-store" }).then((r) => r.json())
      .then((d) => (d.complaint ? setC(d.complaint) : setErr(d.error ?? "Couldn't load this complaint.")))
      .catch(() => setErr("Couldn't load this complaint."));
  }, [id, k]);

  const upload = async (f?: File) => {
    if (!f) return;
    setBusy(true); setErr(null);
    try {
      const fd = await buildFixForm(f);
      const r = await fetch(`/api/fix/${id}?k=${encodeURIComponent(k)}`, { method: "POST", body: fd });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Upload failed");
      setResult(d);
    } catch (e) { setErr(e instanceof Error ? e.message : "Upload failed"); }
    finally { setBusy(false); }
  };

  if (err && !c) return <div className="mx-auto max-w-[560px] p-6 text-[16px]">{err}</div>;
  if (!c) return <div className="mx-auto max-w-[560px] p-6 text-[15px] text-[#5d5d5d]">Loading the complaint…</div>;
  const info = CATEGORY_INFO[c.category];

  return (
    <div className="gpt mx-auto max-w-[560px] px-5 pb-16 pt-8">
      <div className="text-[13px] font-medium text-[#5d5d5d]">Nagrik AI · complaint for {c.authority ?? "your office"}</div>
      <h1 className="mt-1 text-[30px] font-semibold tracking-[-0.01em]">{c.public_id}</h1>
      <p className="mt-1 text-[18px] font-semibold">{info?.label ?? c.category} <span className="font-normal text-[#5d5d5d]">· {info?.hi}</span></p>
      <p className="mt-2 text-[16px] leading-relaxed text-[#3d3d3d]">{c.summary_en}</p>
      {c.has_photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/public/complaints/${c.public_id}/photo`} alt="The citizen's photo (faces and plates blurred)" className="mt-4 aspect-[4/3] w-full rounded-2xl bg-[#f4f4f4] object-cover" />
      )}
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-[18px] bg-[#f7f7f7] p-4 text-[14px]">
        <div className="col-span-2"><dt className="text-[12.5px] text-[#5d5d5d]">Where</dt><dd className="font-medium">{c.address ?? `${c.lat}, ${c.lng}`}</dd></div>
        <div><dt className="text-[12.5px] text-[#5d5d5d]">Filed</dt><dd className="font-medium">{when(c.created_at)}</dd></div>
        <div><dt className="text-[12.5px] text-[#5d5d5d]">Fix by</dt><dd className="font-medium">{when(c.sla_due_at)}</dd></div>
        <div className="col-span-2"><dt className="text-[12.5px] text-[#5d5d5d]">Department</dt><dd className="font-medium">{c.department ?? "—"}</dd></div>
      </dl>
      <a href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`} target="_blank" rel="noopener noreferrer"
        className="mt-3 flex h-11 items-center justify-center rounded-full border border-[#e5e5e5] text-[15px] font-medium hover:bg-[#f4f4f4]">Directions to the spot</a>

      {c.status === "closed" ? (
        <p className="mt-6 rounded-2xl bg-[#e7f6f0] p-4 text-[15px] text-[#0b7a5c]">This complaint is already closed. Thank you.</p>
      ) : result ? (
        <div className={`mt-6 rounded-2xl p-5 text-[15px] leading-relaxed ${result.status === "resolved_pending" ? "bg-[#e7f6f0] text-[#0b5c45]" : "bg-[#fdecea] text-[#8a2a1b]"}`}>
          {result.status === "resolved_pending"
            ? <><b>Photo accepted.</b> Same spot, taken after the complaint, and the problem looks fixed. The citizen is now asked to confirm.</>
            : <><b>Not accepted yet.</b> {result.check.reasons.join(" ")} Please take a new photo at the spot.</>}
        </div>
      ) : null}

      {c.status !== "closed" && result?.status !== "resolved_pending" && (
        <>
          <p className="mt-6 text-[15px] leading-relaxed text-[#3d3d3d]">Fixed it? Stand at the spot and take a photo. We check that it&apos;s the same place (phone location, within 50 m), taken after the complaint, and that the problem is gone.</p>
          <button onClick={() => input.current?.click()} disabled={busy}
            className="mt-4 h-12 w-full rounded-full bg-[#0d0d0d] text-[16px] font-medium text-white transition hover:bg-[#2f2f2f] disabled:bg-[#d7d7d7]">
            {busy ? "Checking the photo…" : "Take the after photo"}
          </button>
          {err && <p className="mt-3 text-[14px] text-[#b42318]">{err}</p>}
          <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
        </>
      )}
      <p className="mt-8 text-[12.5px] leading-snug text-[#8f8f8f]">Nagrik AI is a citizen prototype, not an official government service. Allow location so the place check can pass.</p>
    </div>
  );
}
