"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Win, PixelIcon, Bit } from "@/components/Pixel";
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
  const [late, setLate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ status: string; check: FixCheck } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/fix/${id}?k=${encodeURIComponent(k)}`, { cache: "no-store" }).then((r) => r.json())
      .then((d) => {
        if (!d.complaint) return setErr(d.error ?? "Couldn't load this complaint.");
        setC(d.complaint);
        setLate(!!d.complaint.sla_due_at && new Date(d.complaint.sla_due_at).getTime() < Date.now());
      })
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

  const shell = (body: React.ReactNode) => (
    <main className="relative min-h-dvh overflow-hidden bg-[#F4F6F1] px-4 pb-16 pt-8 text-[#12372A]">
      <div className="dither dither-fade pointer-events-none absolute inset-x-0 top-0 h-[420px]" aria-hidden />
      <div className="relative mx-auto w-full max-w-[560px]">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2">
          <span className="grid h-8 w-8 place-items-center border-2 border-[#12372A] bg-[#8BCB4A] text-[15px] font-semibold">न</span>
          <span className="font-pixel text-[20px] font-bold">NAGRIK AI</span>
        </Link>
        {body}
      </div>
    </main>
  );

  if (err && !c) return shell(<Win title="fix_link.exe" bodyClass="p-6 text-[16px]">{err} Ask the person who sent it for a fresh link.</Win>);
  if (!c) return shell(<Win title="fix_link.exe" bodyClass="p-6 text-[15px] text-[#55625A]">Loading the complaint…</Win>);
  const info = CATEGORY_INFO[c.category];

  return shell(
    <Win title={`fix_link — ${c.public_id}`} bodyClass="p-5 sm:p-6" right={<Bit className={`border-2 border-[#12372A] px-2 py-0.5 ${c.status === "closed" ? "bg-[#D9F2C4]" : late ? "bg-[#FBE3DF]" : "bg-white"}`}>{c.status === "closed" ? "FIXED" : late ? "OVERDUE" : "OPEN"}</Bit>}>
      <Bit className="block text-[#2E5A45]">A CITIZEN REPORTED THIS TO {(c.authority ?? "your office").toUpperCase()}</Bit>
      <h1 className="font-pixel mt-2 text-[34px] font-bold leading-none">{c.public_id}</h1>
      <p className="mt-2 text-[18px] font-semibold">{info?.label ?? c.category} <span className="font-normal text-[#55625A]">· {info?.hi}</span></p>
      <p className="mt-2 text-[16px] leading-relaxed">{c.summary_en}</p>
      {c.has_photo && (
        <figure className="mt-4 border-2 border-[#12372A]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/public/complaints/${c.public_id}/photo`} alt="The citizen's photo (faces and plates blurred)" className="aspect-[4/3] w-full bg-[#E3E8DD] object-cover" />
          <figcaption className="bg-[#12372A] px-2 py-1"><Bit className="text-[#F4F6F1]">BEFORE · CITIZEN&apos;S PHOTO</Bit></figcaption>
        </figure>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-2 border-[#12372A] bg-[#F4F6F1] p-4 text-[14.5px]">
        <div className="col-span-2"><dt className="font-bit text-[17px] text-[#55625A]">WHERE</dt><dd className="font-medium">{c.address ?? `${c.lat}, ${c.lng}`}</dd></div>
        <div><dt className="font-bit text-[17px] text-[#55625A]">FILED</dt><dd className="font-medium">{when(c.created_at)}</dd></div>
        <div><dt className="font-bit text-[17px] text-[#55625A]">FIX BY</dt><dd className={`font-medium ${late ? "text-[#c0392b]" : ""}`}>{when(c.sla_due_at)}</dd></div>
        <div className="col-span-2"><dt className="font-bit text-[17px] text-[#55625A]">DEPARTMENT</dt><dd className="font-medium">{c.department ?? "—"}</dd></div>
      </dl>
      <a href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`} target="_blank" rel="noopener noreferrer"
        className="px-btn mt-4 h-11 w-full bg-white text-[15px]"><PixelIcon name="pin" size={16} />Directions to the spot</a>

      {c.status === "closed" ? (
        <p className="mt-6 border-2 border-[#12372A] bg-[#D9F2C4] p-4 text-[15px]"><b>Already fixed and confirmed by the citizen.</b> Thank you.</p>
      ) : result ? (
        <div className={`mt-6 border-2 border-[#12372A] p-5 text-[15px] leading-relaxed ${result.status === "resolved_pending" ? "bg-[#D9F2C4]" : "bg-[#FBE3DF]"}`}>
          {result.status === "resolved_pending"
            ? <><b>Photo accepted.</b> Same spot, taken after the complaint, and the problem looks fixed. The citizen is now asked: &ldquo;Is it really fixed?&rdquo;</>
            : <><b>Not accepted yet.</b> {result.check.reasons.join(" ")} Please take a new photo at the spot.</>}
        </div>
      ) : null}

      {c.status !== "closed" && result?.status !== "resolved_pending" && (
        <>
          <h2 className="font-pixel mt-6 text-[22px] font-bold">Fixed it? Prove it in one photo</h2>
          <ul className="mt-2 grid gap-1.5 text-[15px]">
            {["Stand at the spot (within 50 m) and allow location", "Take a new photo showing the problem gone", "We check place, time, before vs after, that the photo is new, and that it isn't AI-made"].map((t) => (
              <li key={t} className="flex items-start gap-2.5"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center border-2 border-[#12372A] bg-[#8BCB4A]"><PixelIcon name="check" size={12} /></span>{t}</li>
            ))}
          </ul>
          <button onClick={() => input.current?.click()} disabled={busy}
            className="px-btn mt-5 h-12 w-full bg-[#8BCB4A] text-[17px] disabled:opacity-60">
            <PixelIcon name="arrow" size={16} />{busy ? "Checking the photo…" : "Take the after photo"}
          </button>
          {err && <p className="mt-3 text-[14px] text-[#c0392b]">{err}</p>}
          <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
        </>
      )}
      <Bit className="mt-6 block text-center text-[#55625A]">Nagrik AI is a citizen prototype, not an official government service.</Bit>
    </Win>,
  );
}
