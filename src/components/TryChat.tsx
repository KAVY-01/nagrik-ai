"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { shrinkImage, startWavRecording, type WavRecorder } from "@/lib/wav";
import { CATEGORY_INFO } from "@/lib/categories";

const PinPicker = dynamic(() => import("./PinPicker"), {
  ssr: false,
  loading: () => <div className="grid h-72 place-items-center rounded-2xl bg-neutral-100 text-sm text-neutral-500">Loading map…</div>,
});

type Pin = { lat: number; lng: number; label?: string };
type Outcome = { kind: string; reply: string; publicId?: string; category?: string; department?: string | null; wardNo?: number | null; wardName?: string | null; slaDueAt?: string | null; error?: string };
type Msg = { at?: string } & (
  | { id: number; from: "bot"; type: "text"; text: string }
  | { id: number; from: "bot"; type: "typing" }
  | { id: number; from: "bot"; type: "result"; out: Outcome }
  | { id: number; from: "me"; type: "text"; text: string }
  | { id: number; from: "me"; type: "image"; url: string }
  | { id: number; from: "me"; type: "audio"; url: string; secs: number }
  | { id: number; from: "me"; type: "location"; pin: Pin });

const MAX_REC = 60;
const SPOTS: Pin[] = [
  { label: "Rajwada", lat: 22.7186, lng: 75.8551 },
  { label: "Vijay Nagar", lat: 22.7533, lng: 75.8937 },
  { label: "Palasia", lat: 22.7244, lng: 75.8869 },
];
const SAMPLES = [
  "Rajwada ke paas 3 din se kachra pada hai, badbu aa rahi hai",
  "हमारी गली की स्ट्रीट लाइट एक हफ्ते से बंद है",
  "Big pothole near the bus stop, two bikes fell today",
];
const WELCOME =
  "🙏 Namaste! I'm Nagrik AI for Indore.\nSend a *photo*, *voice note* or *message* about the problem, then share the *location* 📍.\n\nफोटो, वॉइस नोट या मैसेज भेजें और लोकेशन शेयर करें।";

let seq = 1;
const now = () => new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const md = (s: string) => s.split(/(\*[^*]+\*)/g).map((p, i) => (p.startsWith("*") && p.endsWith("*") ? <b key={i}>{p.slice(1, -1)}</b> : p));

export default function TryChat() {
  const [msgs, setMsgs] = useState<Msg[]>([{ id: seq++, from: "bot", type: "text", text: WELCOME }]);
  const [text, setText] = useState("");
  const [attachOpen, setAttachOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [pickPin, setPickPin] = useState<Pin | null>(null);
  const [rec, setRec] = useState<WavRecorder | null>(null);
  const [recSecs, setRecSecs] = useState(0);
  const [busy, setBusy] = useState(false);

  // What has been sent but not yet filed
  const draft = useRef<{ image?: Blob; audio?: Blob; text: string[]; pin?: Pin }>({ text: [] });
  const recRef = useRef<WavRecorder | null>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs]);

  type NewMsg = Msg extends infer M ? (M extends Msg ? Omit<M, "id"> : never) : never; // Omit per union member
  const push = (m: NewMsg) => setMsgs((xs) => [...xs, { ...m, id: seq++, at: now() } as Msg]);
  const botSay = (t: string, delay = 450) => setTimeout(() => push({ from: "bot", type: "text", text: t }), delay);
  const hasContent = () => !!(draft.current.image || draft.current.audio || draft.current.text.length);

  // After every user message: ask for what's missing, or file the complaint.
  const next = () => {
    if (busy) return;
    if (hasContent() && draft.current.pin) return void file();
    if (hasContent()) botSay("📝 Got it. Now share the *location* of the problem 📍\nTap 📎 → Location.");
    else if (draft.current.pin) botSay("📍 Got your location. Now send a *photo*, *voice note* or *message* about the problem.");
  };

  const file = async () => {
    const d = draft.current;
    draft.current = { text: [] };
    setBusy(true);
    const typingId = seq++;
    setMsgs((xs) => [...xs, { id: typingId, from: "bot", type: "typing" }]);
    try {
      const fd = new FormData();
      if (d.image) fd.append("image", d.image, "photo.jpg");
      if (d.audio) fd.append("audio", d.audio, "voice.wav");
      if (d.text.length) fd.append("text", d.text.join("\n"));
      fd.append("lat", String(d.pin!.lat));
      fd.append("lng", String(d.pin!.lng));
      const res = await fetch("/api/complaints", { method: "POST", body: fd });
      const out: Outcome = await res.json();
      if (!res.ok || out.error) throw new Error(out.error || String(res.status));
      setMsgs((xs) => xs.filter((m) => m.id !== typingId).concat({ id: seq++, from: "bot", type: "result", out, at: now() }));
    } catch (e) {
      const busyAi = e instanceof Error && /models failed/.test(e.message);
      setMsgs((xs) => xs.filter((m) => m.id !== typingId).concat({
        id: seq++, from: "bot", type: "text", at: now(),
        text: busyAi ? "⚠️ The AI is busy right now. Please send it again in a few seconds." : "⚠️ Something went wrong on our side. Please try again.",
      }));
      draft.current = d; // keep it so "send again" works
    } finally {
      setBusy(false);
    }
  };

  const sendText = (t = text) => {
    const v = t.trim();
    if (!v || busy) return;
    setText("");
    push({ from: "me", type: "text", text: v });
    draft.current.text.push(v);
    next();
  };

  const onPhoto = async (f?: File) => {
    setAttachOpen(false);
    if (!f) return;
    const blob = await shrinkImage(f);
    push({ from: "me", type: "image", url: URL.createObjectURL(blob) });
    draft.current.image = blob;
    next();
  };

  const stopRec = async (keep = true) => {
    const r = recRef.current;
    if (!r) return;
    recRef.current = null;
    setRec(null);
    if (!keep) return r.cancel();
    const secs = recSecs;
    const blob = await r.stop();
    if (secs < 1) return; // accidental tap
    push({ from: "me", type: "audio", url: URL.createObjectURL(blob), secs });
    draft.current.audio = blob;
    next();
  };
  const startRec = async () => {
    try {
      setRecSecs(0);
      const r = await startWavRecording(MAX_REC, (s) => { setRecSecs(s); if (s >= MAX_REC) void stopRec(); });
      recRef.current = r;
      setRec(r);
    } catch {
      botSay("🎤 I couldn't use your microphone. Allow mic access in the browser, or type the problem instead.", 0);
    }
  };

  const sendPin = (p: Pin) => {
    setMapOpen(false);
    push({ from: "me", type: "location", pin: p });
    draft.current.pin = p;
    next();
  };
  const myLocation = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => setPickPin({ lat: p.coords.latitude, lng: p.coords.longitude, label: "My location" }),
      () => botSay("📍 Couldn't get your location. Tap the map instead.", 0),
      { enableHighAccuracy: true, timeout: 10000 },
    );

  const reset = () => { draft.current = { text: [] }; setMsgs([{ id: seq++, from: "bot", type: "text", text: WELCOME }]); };

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-[#efeae2] [-webkit-tap-highlight-color:transparent]">
      {/* Header */}
      <header className="flex items-center gap-3 bg-[#0b3d2e] px-4 pb-3 pt-[max(env(safe-area-inset-top),12px)] text-white">
        <div className="grid h-10 w-10 place-items-center rounded-full bg-emerald-400/20 text-lg font-semibold text-emerald-200 ring-1 ring-emerald-300/30">न</div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold leading-tight">Nagrik AI</div>
          <div className="text-xs text-emerald-100/70">{busy ? "checking your complaint…" : "Indore civic complaints · test chat"}</div>
        </div>
        <button onClick={reset} className="rounded-full px-3 py-1.5 text-xs font-medium text-emerald-100/80 ring-1 ring-white/20 active:bg-white/10">Restart</button>
      </header>

      {/* Messages */}
      <div className="flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 py-4 [background-image:radial-gradient(rgba(0,0,0,0.035)_1px,transparent_1px)] [background-size:18px_18px]">
        <div className="mx-auto mb-2 w-fit rounded-lg bg-[#fff5c4] px-3 py-1.5 text-center text-[11px] text-neutral-700 shadow-sm">
          🔒 Test mode · filed complaints appear on the public live map
        </div>
        {msgs.map((m) => <Bubble key={m.id} m={m} />)}

        {msgs.length === 1 && (
          <div className="flex flex-wrap justify-end gap-1.5 pt-2">
            {SAMPLES.map((s) => (
              <button key={s} onClick={() => sendText(s)} className="max-w-[85%] rounded-2xl border border-emerald-700/20 bg-white/90 px-3 py-1.5 text-left text-[13px] text-emerald-900 shadow-sm active:bg-white">
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Attach menu */}
      {attachOpen && (
        <>
          <div className="absolute inset-0 z-10" onClick={() => setAttachOpen(false)} />
          <div className="absolute bottom-[calc(72px+env(safe-area-inset-bottom))] left-3 z-20 grid w-[min(320px,calc(100%-24px))] grid-cols-3 gap-2 rounded-2xl bg-white p-3 shadow-xl ring-1 ring-black/5">
            <AttachBtn icon="📷" label="Camera" color="bg-rose-500" onClick={() => camRef.current?.click()} />
            <AttachBtn icon="🖼️" label="Gallery" color="bg-violet-500" onClick={() => galRef.current?.click()} />
            <AttachBtn icon="📍" label="Location" color="bg-emerald-600" onClick={() => { setAttachOpen(false); setPickPin(draft.current.pin ?? null); setMapOpen(true); }} />
          </div>
        </>
      )}
      <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={galRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ""; }} />

      {/* Composer */}
      <div className="flex items-end gap-2 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2">
        {rec ? (
          <div className="flex h-12 flex-1 items-center gap-3 rounded-full bg-white px-4 shadow-sm">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />
            <span className="tabular-nums text-[15px] text-neutral-800">{fmtSecs(recSecs)}</span>
            <span className="text-sm text-neutral-500">Recording… speak in any language</span>
            <button onClick={() => void stopRec(false)} className="ml-auto text-sm font-medium text-red-600">Cancel</button>
          </div>
        ) : (
          <div className="flex min-h-12 flex-1 items-end rounded-[24px] bg-white shadow-sm">
            <button onClick={() => setAttachOpen((o) => !o)} aria-label="Attach" className="grid h-12 w-11 shrink-0 place-items-center text-xl text-neutral-500 active:text-neutral-800">📎</button>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendText(); } }}
              rows={1}
              placeholder="Message"
              className="max-h-28 min-h-12 flex-1 resize-none bg-transparent py-3 text-[16px] leading-6 text-neutral-900 outline-none placeholder:text-neutral-400"
            />
            <button onClick={() => camRef.current?.click()} aria-label="Camera" className="grid h-12 w-11 shrink-0 place-items-center text-xl text-neutral-500 active:text-neutral-800">📷</button>
          </div>
        )}
        <button
          onClick={() => (rec ? void stopRec() : text.trim() ? sendText() : void startRec())}
          disabled={busy}
          aria-label={rec ? "Send voice note" : text.trim() ? "Send" : "Record voice note"}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emerald-700 text-white shadow-md transition active:scale-95 disabled:opacity-50"
        >
          {rec || text.trim() ? <SendIcon /> : <MicIcon />}
        </button>
      </div>

      {/* Location sheet */}
      {mapOpen && (
        <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/40" onClick={() => setMapOpen(false)}>
          <div className="rounded-t-3xl bg-white p-4 pb-[max(env(safe-area-inset-bottom),16px)] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-neutral-300" />
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Share location</h3>
              <button onClick={myLocation} className="rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-800 active:bg-emerald-100">◎ Use my location</button>
            </div>
            <p className="mb-3 text-sm text-neutral-500">Tap where the problem is. Not in Indore? Pick a spot:</p>
            <div className="mb-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
              {SPOTS.map((s) => (
                <button key={s.label} onClick={() => setPickPin(s)}
                  className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-medium ring-1 ${pickPin?.label === s.label ? "bg-neutral-900 text-white ring-neutral-900" : "bg-white text-neutral-800 ring-black/10"}`}>
                  {s.label}
                </button>
              ))}
            </div>
            <PinPicker value={pickPin} onChange={(p) => setPickPin(p)} />
            <button disabled={!pickPin} onClick={() => pickPin && sendPin(pickPin)}
              className="mt-3 h-12 w-full rounded-full bg-emerald-700 text-base font-semibold text-white disabled:bg-neutral-300">
              {pickPin ? `Send ${pickPin.label ?? "this location"}` : "Tap the map to drop a pin"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Bubble({ m }: { m: Msg }) {
  const mine = m.from === "me";
  const wrap = `flex ${mine ? "justify-end" : "justify-start"}`;
  const base = `relative max-w-[82%] rounded-2xl px-3 py-2 text-[15px] leading-snug shadow-sm ${mine ? "rounded-tr-md bg-[#d9fdd3]" : "rounded-tl-md bg-white"}`;
  const time = m.at ? <span className="float-right ml-3 mt-1.5 text-[10px] text-neutral-500">{m.at}{mine && " ✓✓"}</span> : null;

  if (m.type === "typing")
    return <div className={wrap}><div className={`${base} flex items-center gap-2 text-neutral-600`}><Dots /> checking your complaint…</div></div>;

  if (m.type === "image")
    // eslint-disable-next-line @next/next/no-img-element
    return <div className={wrap}><div className={`${base} p-1`}><img src={m.url} alt="Your photo" className="max-h-64 rounded-xl object-cover" /><div className="px-1">{time}</div></div></div>;

  if (m.type === "audio")
    return <div className={wrap}><div className={`${base} w-64`}><audio src={m.url} controls className="h-9 w-full" /><div className="text-[11px] text-neutral-500">🎤 Voice note · {fmtSecs(m.secs)} {time}</div></div></div>;

  if (m.type === "location")
    return (
      <div className={wrap}>
        <div className={`${base} w-56 p-1`}>
          <div className="grid h-24 place-items-center rounded-xl bg-[linear-gradient(135deg,#d1fae5,#ecfccb)] text-3xl">📍</div>
          <div className="px-2 pb-1 pt-1.5 text-sm font-medium">{m.pin.label ?? "Pinned location"}</div>
          <div className="px-2 text-[11px] tabular-nums text-neutral-500">{m.pin.lat.toFixed(4)}, {m.pin.lng.toFixed(4)} {time}</div>
        </div>
      </div>
    );

  if (m.type === "result") {
    const o = m.out;
    const info = o.category ? CATEGORY_INFO[o.category] : undefined;
    return (
      <div className={wrap}>
        <div className={`${base} w-[min(82%,340px)] p-0`}>
          {o.kind === "created" && info && (
            <div className="flex items-center gap-2 rounded-t-2xl px-3 py-2 text-sm font-semibold text-white" style={{ background: info.color }}>
              <span>{o.publicId}</span><span className="opacity-80">·</span><span>{info.label}</span>
            </div>
          )}
          <div className="whitespace-pre-line px-3 py-2">{md(o.reply)}</div>
          {o.kind === "created" && (
            <dl className="mx-3 mb-2 grid grid-cols-2 gap-1.5 text-xs">
              <Fact k="Ward" v={o.wardNo ? `${o.wardNo} · ${o.wardName}` : "—"} />
              <Fact k="Department" v={o.department ?? "—"} />
            </dl>
          )}
          {(o.kind === "created" || o.kind === "duplicate") && (
            <a href="/map" className="block border-t border-neutral-100 px-3 py-2.5 text-center text-sm font-semibold text-emerald-700 active:bg-neutral-50">See it on the live map →</a>
          )}
          <div className="px-3 pb-1.5">{time}</div>
        </div>
      </div>
    );
  }
  return <div className={wrap}><div className={`${base} whitespace-pre-line`}>{md(m.text)}{time}</div></div>;
}

function Fact({ k, v }: { k: string; v: string }) {
  return <div className="rounded-lg bg-neutral-50 px-2 py-1.5"><dt className="text-[10px] text-neutral-500">{k}</dt><dd className="truncate font-medium text-neutral-800">{v}</dd></div>;
}
function AttachBtn({ icon, label, color, onClick }: { icon: string; label: string; color: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1.5 rounded-xl py-2 active:bg-neutral-50">
      <span className={`grid h-12 w-12 place-items-center rounded-full text-xl ${color}`}>{icon}</span>
      <span className="text-xs font-medium text-neutral-700">{label}</span>
    </button>
  );
}
const Dots = () => <span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-neutral-400" style={{ animationDelay: `${i * 120}ms` }} />)}</span>;
const MicIcon = () => <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" /></svg>;
const SendIcon = () => <svg viewBox="0 0 24 24" className="h-6 w-6 translate-x-0.5" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" /></svg>;
const fmtSecs = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
