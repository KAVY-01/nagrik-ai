"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import exifr from "exifr";
import { shrinkImage } from "@/lib/wav";
import { aiLabelsInFile } from "@/lib/aiMarkersClient";
import { CATEGORY_INFO } from "@/lib/categories";
import type { OfficerComplaint } from "@/lib/fixloop";
import type { FixCheck } from "@/lib/fixcheck";
import { Win, PixelIcon, Bit } from "@/components/Pixel";

const DEPTS = ["all", "Health (Swachh Bharat Mission)", "Health", "Swachh Bharat Mission (CT/PT)", "PWD", "Electricity & Mechanical", "Water Works & Drainage", "Zonal Office",
  // outside Indore (plain department types)
  "Solid waste / sanitation", "Public health / sanitation", "Sanitation (public toilets)", "Roads / public works", "Street lighting / electrical", "Water supply & sewerage", "Ward / zonal office"];
const TABS = [["open", "To fix"], ["flagged", "Flagged"], ["done", "Fixed"]] as const;
const PASS_KEY = "nagrik-officer-pass";
const MAX_DIRECT = 4 * 1024 * 1024; // Vercel's request limit is ~4.5 MB

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—");
function due(iso: string | null) {
  if (!iso) return { text: "No target", late: false };
  const h = Math.round((new Date(iso).getTime() - Date.now()) / 3_600_000);
  return h >= 0 ? { text: h < 1 ? "Due within the hour" : `Due in ${h} h`, late: false } : { text: `${Math.abs(h)} h overdue`, late: true };
}

export default function OfficerConsole() {
  const [pass, setPass] = useState<string | null>(() => { try { return sessionStorage.getItem(PASS_KEY); } catch { return null; } });
  const [passInput, setPassInput] = useState("");
  const [dept, setDept] = useState("all");
  const [auth, setAuth] = useState("all");
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("open");
  const [rows, setRows] = useState<OfficerComplaint[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);

  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!pass) return;
    let alive = true;
    fetch(`/api/officer/complaints?department=${encodeURIComponent(dept)}&status=${tab}`, { headers: { "x-officer-pass": pass }, cache: "no-store" })
      .then(async (r) => {
        if (!alive) return;
        if (r.status === 401) { try { sessionStorage.removeItem(PASS_KEY); } catch {} setPass(null); setErr("Wrong passcode."); return; }
        const d = await r.json();
        if (!alive) return;
        if (d.error) setErr(d.error); else { setErr(null); setRows(d.complaints); }
      })
      .catch(() => alive && setErr("Could not load the queue."));
    return () => { alive = false; };
  }, [pass, dept, tab, reload]);
  const load = useCallback(() => setReload((n) => n + 1), []);

  const selected = useMemo(() => rows?.find((r) => r.public_id === sel) ?? null, [rows, sel]);
  // Which body the complaint went to (IMC, a town council, a gram panchayat...). Filtered here, in the browser.
  const authorities = useMemo(() => [...new Set((rows ?? []).map((r) => r.authority ?? "Unknown"))].sort(), [rows]);
  const shown = useMemo(() => auth === "all" ? rows : rows?.filter((r) => (r.authority ?? "Unknown") === auth) ?? null, [rows, auth]);

  if (!pass) {
    return (
      <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#F4F6F1] p-4 text-[#12372A]">
        <div className="dither dither-fade pointer-events-none absolute inset-x-0 top-0 h-[520px]" aria-hidden />
        <div className="relative w-full max-w-[440px]">
          <Link href="/" className="mb-6 flex items-center justify-center gap-2">
            <span className="grid h-8 w-8 place-items-center border-2 border-[#12372A] bg-[#8BCB4A] text-[15px] font-semibold">न</span>
            <span className="font-pixel text-[20px] font-bold">NAGRIK AI</span>
          </Link>
          <Win title="officer_login.exe" bodyClass="p-6">
            <form onSubmit={(e) => { e.preventDefault(); const p = passInput.trim(); try { sessionStorage.setItem(PASS_KEY, p); } catch {} setPass(p); }}>
              <span className="grid h-12 w-12 place-items-center border-2 border-[#12372A] bg-[#D9F2C4]"><PixelIcon name="office" size={26} /></span>
              <h1 className="font-pixel mt-4 text-[30px] font-bold leading-none">Officer sign-in</h1>
              <p className="mt-3 text-[15.5px] leading-relaxed">The city office&apos;s side of Nagrik AI. See the complaints, then upload an after photo to run the fix check.</p>

              <div className="mt-5 flex items-center justify-between gap-3 border-2 border-dashed border-[#12372A] bg-[#D9F2C4] px-4 py-3">
                <div>
                  <Bit className="block whitespace-nowrap text-[#2E5A45]">JUDGES’ PASSCODE</Bit>
                  <div className="font-pixel text-[32px] font-bold leading-none tracking-[0.2em]">1234</div>
                </div>
                <button type="button" onClick={() => setPassInput("1234")} className="px-btn h-10 shrink-0 bg-white px-4 text-[15px]">Use it</button>
              </div>

              <label htmlFor="officer-pass" className="font-bit mt-5 block text-[18px] text-[#55625A]">PASSCODE</label>
              <input id="officer-pass" autoFocus type="password" value={passInput} onChange={(e) => setPassInput(e.target.value)} placeholder="••••"
                className="mt-1 h-12 w-full border-2 border-[#12372A] bg-white px-4 text-[17px] outline-none focus:bg-[#F4F6F1]" />
              {err && <p className="mt-2 text-[15px] text-[#c0392b]">{err}</p>}
              <button className="px-btn mt-5 h-12 w-full bg-[#8BCB4A] text-[17px]"><PixelIcon name="arrow" size={16} />Open the queue</button>
              <Bit className="mt-4 block text-center text-[#55625A]">A real deployment would use IMC staff logins.</Bit>
            </form>
          </Win>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-sand-light text-ink">
      <header className="sticky top-0 z-20 grid grid-cols-[56px_1fr_auto] gap-2 bg-sand-light p-2">
        <Link href="/" className="grid place-items-center bg-forest font-display text-[22px] text-sand" aria-label="Home">न</Link>
        <div className="flex items-center bg-sand px-4 text-[17px] font-semibold text-forest-deep">Officer queue</div>
        <button onClick={() => { try { sessionStorage.removeItem(PASS_KEY); } catch {} setPass(null); }} className="press rounded-full bg-ivory px-4 text-[15px] font-semibold text-forest">Sign out</button>
      </header>

      <div className="px-2 pb-2">
        <div className="flex gap-2">
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => { setTab(k); setSel(null); }} className={`press h-11 flex-1 text-[16px] font-semibold ${tab === k ? "bg-forest text-sand-light" : "bg-ivory text-forest"}`}>{l}</button>
          ))}
        </div>
        <select value={dept} onChange={(e) => { setDept(e.target.value); setSel(null); }} className="mt-2 h-11 w-full bg-ivory px-3 text-[16px] text-ink outline-none">
          {DEPTS.map((d) => <option key={d} value={d}>{d === "all" ? "All departments" : d}</option>)}
        </select>
        <select value={auth} onChange={(e) => { setAuth(e.target.value); setSel(null); }} aria-label="Authority" className="mt-2 h-11 w-full bg-ivory px-3 text-[16px] text-ink outline-none">
          <option value="all">All authorities (IMC, councils, gram panchayats…)</option>
          {[...new Set([...authorities, ...(auth !== "all" ? [auth] : [])])].map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      <div className="grid gap-2 px-2 pb-6 lg:grid-cols-[minmax(0,420px)_1fr]">
        <ul className={`flex flex-col gap-2 ${selected ? "hidden lg:flex" : ""}`}>
          {shown === null && <li className="bg-ivory p-5 text-[16px] text-muted">Loading…</li>}
          {shown?.length === 0 && <li className="bg-ivory p-5 text-[16px] text-muted">Nothing here. {tab === "open" ? "All caught up." : ""}</li>}
          {shown?.map((c) => {
            const info = CATEGORY_INFO[c.category]; const d = due(c.sla_due_at);
            return (
              <li key={c.public_id}>
                <button onClick={() => setSel(c.public_id)} className={`press flex w-full gap-3 p-3 text-left ${sel === c.public_id ? "bg-marigold" : "bg-ivory hover:bg-sand"}`}>
                  {c.before_url
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={c.before_url} alt="" className="h-20 w-20 shrink-0 object-cover" />
                    : <span className="grid h-20 w-20 shrink-0 place-items-center bg-sand text-[13px] text-muted">No photo</span>}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-display text-[20px] tracking-[-0.02em] text-forest">{c.urgent ? "🚨 " : ""}{info?.label ?? c.category}</span>
                      <span className="shrink-0 text-[13px] tabular-nums text-muted">{c.public_id}</span>
                    </span>
                    <span className="mt-0.5 block truncate text-[15px] text-ink">{c.summary_en}</span>
                    <span className="mt-1 flex flex-wrap gap-x-3 text-[13px] text-muted">
                      <span>{c.is_test ? <b className="text-alert">{c.ward_name}</b> : <>Ward {c.ward_no}{c.ward_name ? ` · ${c.ward_name}` : ""}</>}</span>
                      {c.status === "flagged" ? <span className="font-semibold text-alert">Flagged</span> : tab === "open" && <span className={d.late ? "font-semibold text-alert" : ""}>{d.text}</span>}
                      {c.upvotes > 0 && <span>{c.upvotes + 1} reports</span>}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          {err && <li className="bg-ivory p-4 text-[15px] text-alert">{err}</li>}
        </ul>

        {selected && <Detail c={selected} pass={pass} onBack={() => setSel(null)} onDone={load} />}
        {!selected && <div className="hidden bg-ivory p-8 text-[17px] text-muted lg:block">Pick a complaint to see it and upload the after photo.</div>}
      </div>
    </main>
  );
}

function Detail({ c, pass, onBack, onDone }: { c: OfficerComplaint; pass: string; onBack: () => void; onDone: () => void }) {
  const info = CATEGORY_INFO[c.category];
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ status: string; check: FixCheck; notified: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const cam = useRef<HTMLInputElement>(null), gal = useRef<HTMLInputElement>(null);
  const fileRef = useRef<File | null>(null);
  // Once a new photo is picked, hide the old saved result until this photo's check comes back.
  const check = busy ? null : result?.check ?? (preview ? null : c.fix_check);

  const pick = (f?: File) => { if (!f) return; fileRef.current = f; setPreview(URL.createObjectURL(f)); setResult(null); setErr(null); };

  const here = () => new Promise<GeolocationPosition | null>((res) => {
    if (!navigator.geolocation) return res(null);
    navigator.geolocation.getCurrentPosition((p) => res(p), () => res(null), { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
  });

  const submit = async () => {
    const f = fileRef.current; if (!f) return;
    setBusy(true); setErr(null);
    try {
      const [pos, ex, aiMeta] = await Promise.all([here(), exifr.parse(f, { gps: true, pick: ["DateTimeOriginal", "CreateDate", "latitude", "longitude"] }).catch(() => null), aiLabelsInFile(f)]);
      const fd = new FormData();
      if (aiMeta) fd.append("ai_meta", aiMeta);
      // Send the original when small enough (server reads its EXIF); otherwise shrink and send the EXIF we read here.
      if (f.size <= MAX_DIRECT) fd.append("photo", f, f.name || "after.jpg");
      else {
        fd.append("photo", await shrinkImage(f, 2000, 0.85), "after.jpg");
        if (typeof ex?.latitude === "number") { fd.append("exif_lat", String(ex.latitude)); fd.append("exif_lng", String(ex.longitude)); }
        const t = ex?.DateTimeOriginal ?? ex?.CreateDate; if (t instanceof Date) fd.append("exif_time", t.toISOString());
      }
      if (pos) { fd.append("lat", String(pos.coords.latitude)); fd.append("lng", String(pos.coords.longitude)); fd.append("accuracy", String(pos.coords.accuracy)); }
      const r = await fetch(`/api/officer/complaints/${c.public_id}/fix`, { method: "POST", headers: { "x-officer-pass": pass }, body: fd });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Upload failed");
      setResult(d); onDone();
    } catch (e) { setErr(e instanceof Error ? e.message : "Upload failed"); }
    finally { setBusy(false); }
  };

  return (
    <section className="bg-ivory p-4 md:p-6">
      <button onClick={onBack} className="press rounded-full mb-3 text-[15px] font-semibold text-forest lg:hidden">← Back to the queue</button>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-[30px] leading-none tracking-[-0.03em] text-forest">{info?.label ?? c.category}</h2>
        <span className="text-[15px] tabular-nums text-muted">{c.public_id}</span>
      </div>
      <p className="mt-2 text-[17px] leading-relaxed">{c.summary_en}</p>
      <p className="text-[16px] text-muted">{c.summary_hi}</p>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[15px] md:grid-cols-4">
        <div><dt className="text-muted">Ward</dt><dd className="font-semibold">{c.is_test ? <span className="text-alert">{c.ward_name}</span> : <>{c.ward_no}{c.ward_name ? ` · ${c.ward_name}` : ""}</>}</dd></div>
        <div><dt className="text-muted">Authority</dt><dd className="font-semibold">{c.authority ?? "—"}</dd></div>
        <div><dt className="text-muted">Department</dt><dd className="font-semibold">{c.department}</dd></div>
        <div><dt className="text-muted">Reported</dt><dd className="font-semibold">{fmt(c.created_at)}</dd></div>
        <div><dt className="text-muted">Fix by</dt><dd className="font-semibold">{fmt(c.sla_due_at)}</dd></div>
      </dl>
      <a href={`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-[16px] font-semibold text-forest underline underline-offset-4">Directions to the spot</a>
      <AdminDelete id={c.public_id} onDeleted={() => { onDone(); onBack(); }} />

      <div className="mt-5 grid grid-cols-2 gap-2">
        <figure className="overflow-hidden rounded-2xl bg-sand-light">
          {c.before_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={c.before_url} alt="Citizen's photo" className="aspect-[4/3] w-full object-cover" />
            : <div className="grid aspect-[4/3] place-items-center text-[15px] text-muted">No photo from the citizen</div>}
          <figcaption className="p-2 text-[13px] text-forest-deep">Before (citizen)</figcaption>
        </figure>
        <figure className="overflow-hidden rounded-2xl bg-sand-light">
          {preview || c.after_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={preview ?? c.after_url!} alt="After photo" className="aspect-[4/3] w-full object-cover" />
            : <div className="grid aspect-[4/3] place-items-center p-3 text-center text-[15px] text-muted">Take the after photo at the spot</div>}
          <figcaption className="p-2 text-[13px] text-forest-deep">After (officer)</figcaption>
        </figure>
      </div>

      {c.status !== "closed" && c.status !== "resolved_pending" && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button onClick={() => cam.current?.click()} className="press rounded-full h-12 bg-forest text-[16px] font-semibold text-sand-light">Take photo</button>
          <button onClick={() => gal.current?.click()} className="press rounded-full h-12 bg-sand text-[16px] font-semibold text-forest-deep">From gallery</button>
          <input ref={cam} type="file" accept="image/*" capture="environment" className="rounded-full hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          <input ref={gal} type="file" accept="image/*" className="rounded-full hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          <button disabled={!preview || busy} onClick={submit} className="press rounded-full col-span-2 h-12 bg-marigold text-[17px] font-semibold text-forest-deep disabled:opacity-50">
            {busy ? "Checking the photo…" : "Mark fixed and run the check"}
          </button>
          <p className="col-span-2 text-[13px] text-muted">We use the photo&apos;s GPS and time, or your phone&apos;s location, plus an AI comparison with the citizen&apos;s photo. Allow location when asked.</p>
        </div>
      )}
      {err && <p className="mt-3 bg-alert/10 p-3 text-[15px] text-alert">{err}</p>}

      {check && (
        <div className={`mt-4 p-4 ${check.ok ? "bg-forest text-sand-light" : "bg-alert text-ivory"}`}>
          <div className="text-[20px] font-semibold">{check.ok ? (c.status === "closed" ? "Fixed and confirmed by the citizen" : "Check passed. Waiting for the citizen to confirm.") : "Flagged for a supervisor"}</div>
          <ul className="mt-3 space-y-1.5 text-[15px]">
            <li><b className={check.place.ok ? "text-[#0b7a5c]" : "text-alert"}>{check.place.ok ? "Pass" : "Fail"}</b> Place: {check.place.meters === null ? "no location" : `${check.place.meters} m from the complaint`} ({check.place.source.replaceAll("_", " ")})</li>
            <li><b className={check.time.ok ? "text-[#0b7a5c]" : "text-alert"}>{check.time.ok ? "Pass" : "Fail"}</b> Time: taken {fmt(check.time.takenAt)} ({check.time.source.replaceAll("_", " ")})</li>
            <li><b className={check.ai.ok ? "text-[#0b7a5c]" : "text-alert"}>{check.ai.ok ? "Pass" : "Fail"}</b> AI: {check.ai.fixed ? "looks fixed" : "not visibly fixed"}{check.ai.samePlace === false ? ", different spot" : check.ai.samePlace ? ", same spot" : ""} ({Math.round(check.ai.confidence * 100)}%). {check.ai.reason}</li>
            {check.real && <li><b className={check.real.ok ? "text-[#0b7a5c]" : "text-alert"}>{check.real.ok ? "Pass" : "Fail"}</b> Real photo: {check.real.ok ? `not AI-made${check.real.camera ? ` (camera: ${check.real.camera})` : ""}` : check.real.detail}</li>}
            {check.reuse && <li><b className={check.reuse.ok ? "text-[#0b7a5c]" : "text-alert"}>{check.reuse.ok ? "Pass" : "Fail"}</b> New photo: {check.reuse.ok ? "not used before" : `already used for ${check.reuse.matchId}`}</li>}
          </ul>
          {result && <p className="mt-3 text-[13px] opacity-80">{result.notified === "whatsapp" ? "The citizen was asked on WhatsApp." : result.notified === "web" ? "The citizen will see it in their chat." : ""}</p>}
        </div>
      )}
    </section>
  );
}

/** Admin only: permanently delete a complaint. Asks for the private admin passcode (not the public demo one). */
function AdminDelete({ id, onDeleted }: { id: string; onDeleted: () => void }) {
  const [msg, setMsg] = useState<string | null>(null);
  const del = async () => {
    let key = "";
    try { key = sessionStorage.getItem("nagrik-admin-pass") ?? ""; } catch {}
    if (!key) key = window.prompt("Admin passcode (not the demo passcode):")?.trim() ?? "";
    if (!key) return;
    if (!window.confirm(`Permanently delete ${id}, its photos and any repeat reports merged into it? This can't be undone.`)) return;
    const r = await fetch(`/api/officer/complaints/${id}`, { method: "DELETE", headers: { "x-admin-pass": key } });
    const d = await r.json().catch(() => ({}));
    if (r.status === 401) { try { sessionStorage.removeItem("nagrik-admin-pass"); } catch {} setMsg("Wrong admin passcode."); return; }
    if (!r.ok) { setMsg(d.error ?? "Delete failed."); return; }
    try { sessionStorage.setItem("nagrik-admin-pass", key); } catch {}
    setMsg(`Deleted ${(d.deleted ?? [id]).join(", ")}.`);
    setTimeout(onDeleted, 900);
  };
  return (
    <div className="mt-3">
      <button onClick={del} className="text-[13px] text-muted underline underline-offset-4 hover:text-alert">Delete complaint (admin only)</button>
      {msg && <span className="ml-2 text-[13px] text-alert">{msg}</span>}
    </div>
  );
}
