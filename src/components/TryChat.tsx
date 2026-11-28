"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { shrinkImage, startWavRecording, type WavRecorder } from "@/lib/wav";
import AppInstall from "@/components/AppInstall";
import { CATEGORY_INFO } from "@/lib/categories";
import { useBackToClose } from "@/lib/useBackToClose";

const PinPicker = dynamic(() => import("./PinPicker"), {
  ssr: false,
  loading: () => <div className="grid h-72 place-items-center rounded-2xl bg-sand-light text-sm text-muted">Loading map…</div>,
});

type Pin = { lat: number; lng: number; label?: string };
type Outcome = { kind: string; reply: string; confirmToken?: string; publicId?: string; category?: string; department?: string | null; wardNo?: number | null; wardName?: string | null; slaDueAt?: string | null; error?: string };
type Msg = { id: number; at?: string } & (
  | { from: "bot"; type: "text"; text: string }
  | { from: "bot"; type: "typing" }
  | { from: "bot"; type: "result"; out: Outcome }
  | { from: "bot"; type: "fix"; publicId: string; afterUrl: string | null; reason: string; answered?: "yes" | "no" }
  | { from: "me"; type: "text"; text: string }
  | { from: "me"; type: "image"; url?: string }
  | { from: "me"; type: "audio"; url?: string; secs: number }
  | { from: "me"; type: "location"; pin: Pin }
);
type NewMsg = Msg extends infer M ? (M extends Msg ? Omit<M, "id" | "at"> : never) : never;

const STORE = "nagrik-try-chat-v1";
const TOKENS = "nagrik-try-tokens-v1"; // { "NGR-0012": "token" } for complaints filed from this browser
const readTokens = (): Record<string, string> => { try { return JSON.parse(sessionStorage.getItem(TOKENS) || "{}"); } catch { return {}; } };
const saveToken = (id: string, t: string) => { try { sessionStorage.setItem(TOKENS, JSON.stringify({ ...readTokens(), [id]: t })); } catch {} };
const MAX_REC = 60;
const SPOTS: Pin[] = [
  { label: "Rajwada", lat: 22.7186, lng: 75.8551 },
  { label: "Vijay Nagar", lat: 22.7533, lng: 75.8937 },
  { label: "Palasia", lat: 22.7244, lng: 75.8869 },
  { label: "Sarafa Bazaar", lat: 22.7179, lng: 75.8569 },
];
const SAMPLES = [
  "Rajwada ke paas 3 din se kachra pada hai, badbu aa rahi hai",
  "हमारी गली की स्ट्रीट लाइट एक हफ्ते से बंद है",
  "Big pothole near the bus stop, two bikes slipped today",
];
const WELCOME =
  "Namaste! I'm Nagrik AI for Indore.\nSend a *photo*, *voice note* or *message* about the problem, then share the *location*.\n\nनमस्ते! मैं इंदौर के लिए नागरिक AI हूँ।\nसमस्या की *फोटो*, *वॉइस नोट* या *मैसेज* भेजें, फिर *लोकेशन* शेयर करें।";

const clock = () => new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const md = (s: string) => s.split(/(\*[^*]+\*)/g).map((p, i) => (p.startsWith("*") && p.endsWith("*") ? <b key={i} className="font-semibold">{p.slice(1, -1)}</b> : p));
const fmtSecs = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const welcome = (): Msg[] => [{ id: 1, from: "bot", type: "text", text: WELCOME }];

// Restore the conversation after Back/reload (photos/voice can't be stored, so they come back as labels).
function loadChat(): Msg[] {
  try {
    const raw = sessionStorage.getItem(STORE);
    if (!raw) return welcome();
    const xs = JSON.parse(raw) as Msg[];
    return xs.length ? xs : welcome();
  } catch { return welcome(); }
}
function saveChat(xs: Msg[]) {
  try {
    sessionStorage.setItem(STORE, JSON.stringify(
      xs.filter((m) => m.type !== "typing").map((m) => (m.type === "image" || m.type === "audio" ? { ...m, url: undefined } : m)),
    ));
  } catch { /* private mode etc. */ }
}

export default function TryChat() {
  const [msgs, setMsgs] = useState<Msg[]>(loadChat);
  const [text, setText] = useState("");
  const [attachOpen, setAttachOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [pickPin, setPickPin] = useState<Pin | null>(null);
  const [rec, setRec] = useState<WavRecorder | null>(null);
  const [recSecs, setRecSecs] = useState(0);
  const [busy, setBusy] = useState(false);

  const seq = useRef(Math.max(...msgs.map((m) => m.id)) + 1);
  const draft = useRef<{ image?: Blob; audio?: Blob; text: string[]; pin?: Pin }>({ text: [] });
  const recRef = useRef<WavRecorder | null>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const closeAttach = useCallback(() => setAttachOpen(false), []);
  const closeMap = useCallback(() => setMapOpen(false), []);
  useBackToClose(attachOpen, closeAttach);
  useBackToClose(mapOpen, closeMap);

  useEffect(() => { saveChat(msgs); }, [msgs]);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: msgs.length > 2 ? "smooth" : "auto" });
  }, [msgs]);

  // Warn before leaving with something half-sent or a recording running
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      const d = draft.current;
      if (recRef.current || busy || d.image || d.audio || d.text.length) { e.preventDefault(); }
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [busy]);

  // Auto-grow the message box
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  }, [text]);

  const push = (m: NewMsg) => setMsgs((xs) => [...xs, { ...m, id: seq.current++, at: clock() } as Msg]);
  const botSay = (t: string, delay = 500) => setTimeout(() => push({ from: "bot", type: "text", text: t }), delay);
  const hasContent = () => !!(draft.current.image || draft.current.audio || draft.current.text.length);

  const next = () => {
    if (hasContent() && draft.current.pin) return void file();
    if (hasContent()) botSay("Got it. Now share the *location* of the problem.\nTap ＋ → *Location*.");
    else if (draft.current.pin) botSay("Got your location. Now send a *photo*, *voice note* or *message* about the problem.");
  };

  const file = async () => {
    const d = draft.current;
    draft.current = { text: [] };
    setBusy(true);
    const typingId = seq.current++;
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
      if (out.publicId && out.confirmToken) saveToken(out.publicId, out.confirmToken);
      setMsgs((xs) => xs.filter((m) => m.id !== typingId).concat({ id: seq.current++, at: clock(), from: "bot", type: "result", out: { ...out, confirmToken: undefined } }));
    } catch (e) {
      const busyAi = e instanceof Error && /models failed/.test(e.message);
      draft.current = d; // keep it so the person can just retry
      setMsgs((xs) => xs.filter((m) => m.id !== typingId).concat({
        id: seq.current++, at: clock(), from: "bot", type: "text",
        text: busyAi ? "The AI is busy right now. Send the location again in a few seconds to retry." : "Something went wrong on our side. Send the location again to retry.",
      }));
    } finally {
      setBusy(false);
    }
  };

  // Close the loop: watch complaints filed here; when an officer's fix passes the check, ask "is it fixed?"
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      const tokens = readTokens();
      const asked = new Set(msgs.filter((m) => m.type === "fix").map((m) => (m as { publicId: string }).publicId));
      for (const [id, token] of Object.entries(tokens)) {
        if (asked.has(id)) continue;
        const r = await fetch(`/api/complaints/${id}/status?token=${encodeURIComponent(token)}`, { cache: "no-store" }).catch(() => null);
        const d = r && r.ok ? await r.json() : null;
        if (!alive || !d || d.status !== "resolved_pending") continue;
        setMsgs((xs) => xs.some((m) => m.type === "fix" && m.publicId === id) ? xs
          : [...xs, { id: seq.current++, at: clock(), from: "bot", type: "fix", publicId: id, afterUrl: d.afterUrl, reason: d.fixCheck?.ai?.reason ?? "" }]);
      }
    };
    const t = setInterval(tick, 12_000);
    void tick();
    return () => { alive = false; clearInterval(t); };
  }, [msgs]);

  const answerFix = async (id: string, fixed: boolean) => {
    const token = readTokens()[id];
    if (!token) return;
    setMsgs((xs) => xs.map((m) => (m.type === "fix" && m.publicId === id ? { ...m, answered: fixed ? "yes" : "no" } : m)));
    const r = await fetch(`/api/complaints/${id}/confirm`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, fixed }) }).catch(() => null);
    botSay(r && r.ok
      ? fixed ? `Thank you! ${id} is now closed.` : `Thanks for telling us. ${id} is reopened and goes back to the department.`
      : "Sorry, I couldn't record that. Please try again.", 300);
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
    if (!f || busy) return;
    const blob = await shrinkImage(f);
    push({ from: "me", type: "image", url: URL.createObjectURL(blob) });
    draft.current.image = blob;
    next();
  };

  // Photo shared from the phone's gallery (Android: Share → Nagrik AI). public/sw.js parks it in a local cache.
  const sharedDone = useRef(false);
  useEffect(() => {
    const flag = new URLSearchParams(window.location.search).get("shared");
    if (flag === null || sharedDone.current) return;
    sharedDone.current = true;
    window.history.replaceState(null, "", "/try");
    if (flag !== "1" || !("caches" in window)) {
      botSay("I couldn't receive that photo. Tap ＋ → *Gallery* to add it.", 300);
      return;
    }
    void (async () => {
      const cache = await caches.open("nagrik-share");
      const [img, txt] = await Promise.all([cache.match("/shared/image"), cache.match("/shared/text")]);
      await Promise.all([cache.delete("/shared/image"), cache.delete("/shared/text")]);
      const t = txt ? (await txt.text()).trim() : "";
      if (t) { push({ from: "me", type: "text", text: t }); draft.current.text.push(t); }
      if (img) {
        const blob = await img.blob();
        await onPhoto(new File([blob], "shared.jpg", { type: blob.type || "image/jpeg" }));
      } else if (t) next();
      else botSay("I couldn't receive that photo. Tap ＋ → *Gallery* to add it.", 300);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopRec = async (keep = true) => {
    const r = recRef.current;
    if (!r) return;
    recRef.current = null;
    setRec(null);
    if (!keep) return r.cancel();
    const secs = recSecs;
    const blob = await r.stop();
    if (secs < 1) return;
    push({ from: "me", type: "audio", url: URL.createObjectURL(blob), secs });
    draft.current.audio = blob;
    next();
  };
  const startRec = async () => {
    if (busy) return;
    try {
      setRecSecs(0);
      const r = await startWavRecording(MAX_REC, (s) => { setRecSecs(s); if (s >= MAX_REC) void stopRec(); });
      recRef.current = r;
      setRec(r);
    } catch {
      botSay("I couldn't use your microphone. Allow mic access in the browser, or type the problem instead.", 0);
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
      () => botSay("Couldn't get your location. Tap the map instead.", 0),
      { enableHighAccuracy: true, timeout: 10000 },
    );

  const restart = () => {
    if (busy) return;
    draft.current = { text: [] };
    seq.current = 2;
    setMsgs(welcome());
  };

  const showSamples = msgs.length === 1 && !busy;

  return (
    <div data-ui className="app-screen relative flex h-full flex-col overflow-hidden bg-sand-light">
      {/* Header */}
      <header className="relative z-10 flex items-center gap-3 bg-forest px-4 pb-3 pt-[max(env(safe-area-inset-top),14px)] text-sand-light shadow-[0_1px_0_rgba(0,0,0,0.15)]">
        <Link href="/" className="-ml-1 grid h-9 w-9 place-items-center rounded-full text-sand/80 transition hover:bg-white/10 active:scale-95" aria-label="Home">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M15 18l-6-6 6-6" /></svg>
        </Link>
        <div className="relative">
          <div className="grid h-10 w-10 place-items-center rounded-full bg-sand font-display text-xl text-forest">न</div>
          <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-marigold ring-2 ring-forest" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold leading-tight tracking-tight">Nagrik AI</div>
          <div className="truncate text-xs text-sand/70 transition-all">{busy ? "checking your complaint…" : rec ? "listening…" : "Indore · replies in seconds"}</div>
        </div>
        <AppInstall className="shrink-0 rounded-full bg-marigold px-3 py-1.5 text-xs font-semibold text-forest-deep transition active:scale-95" />
        <button onClick={restart} disabled={busy} className="shrink-0 rounded-full px-3 py-1.5 text-xs font-medium text-sand/80 ring-1 ring-sand/25 transition hover:bg-white/5 active:scale-95 disabled:opacity-40">
          New chat
        </button>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-3 pb-4 pt-4">
        <div className="mx-auto mb-1 w-fit rounded-full bg-ivory px-3 py-1 text-center text-[12px] text-muted">
          Test chat · complaints appear on the public live map
        </div>
        {msgs.map((m) => <Bubble key={m.id} m={m} onFix={answerFix} />)}

        {showSamples && (
          <div className="anim-rise space-y-1.5 pt-2" style={{ animationDelay: "250ms" }}>
            <div className="pr-1 text-right text-[13px] font-semibold text-muted">Or try one of these</div>
            {SAMPLES.map((s) => (
              <div key={s} className="flex justify-end">
                <button onClick={() => sendText(s)}
                  className="max-w-[85%] rounded-2xl rounded-br-md border border-forest/15 bg-ivory px-3.5 py-2 text-left text-[14px] text-forest shadow-[0_1px_2px_rgba(20,40,28,0.06)] transition hover:border-forest/30 active:scale-[0.98]">
                  {s}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Attach menu */}
      {attachOpen && (
        <>
          <button aria-label="Close menu" className="anim-fade absolute inset-0 z-20 bg-forest-deep/10" onClick={() => setAttachOpen(false)} />
          <div className="anim-pop absolute bottom-[calc(76px+env(safe-area-inset-bottom))] left-3 z-30 grid w-[min(330px,calc(100%-24px))] grid-cols-3 gap-1 rounded-3xl bg-ivory p-3 shadow-[0_20px_50px_-12px_rgba(20,40,28,0.35)] ring-1 ring-forest/10">
            <AttachBtn label="Camera" onClick={() => camRef.current?.click()} icon={<CamIcon />} tone="bg-forest" />
            <AttachBtn label="Gallery" onClick={() => galRef.current?.click()} icon={<GalleryIcon />} tone="bg-forest-soft" />
            <AttachBtn label="Location" onClick={() => { setAttachOpen(false); setPickPin(draft.current.pin ?? null); setTimeout(() => setMapOpen(true), 60); }} icon={<PinIcon />} tone="bg-marigold" />
          </div>
        </>
      )}
      <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={galRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ""; }} />

      {/* Composer */}
      <div className="relative z-10 flex items-end gap-2 bg-sand px-2.5 pb-[max(env(safe-area-inset-bottom),10px)] pt-2.5">
        {rec ? (
          <div className="anim-fade flex h-12 flex-1 items-center gap-3 rounded-full bg-ivory px-4 ring-1 ring-forest/10">
            <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-alert/60" /><span className="relative h-2.5 w-2.5 rounded-full bg-alert" /></span>
            <span className="tabular-nums text-[15px] font-medium text-ink">{fmtSecs(recSecs)}</span>
            <span className="truncate text-sm text-muted">Speak in any language</span>
            <button onClick={() => void stopRec(false)} className="ml-auto text-sm font-medium text-alert active:opacity-60">Cancel</button>
          </div>
        ) : (
          <div className="flex min-h-12 flex-1 items-end rounded-[26px] bg-ivory ring-1 ring-forest/10 transition focus-within:ring-forest/30">
            <button onClick={() => setAttachOpen((o) => !o)} disabled={busy} aria-label="Attach photo or location"
              className={`grid h-12 w-12 shrink-0 place-items-center text-forest/70 transition active:scale-90 disabled:opacity-40 ${attachOpen ? "rotate-45" : ""}`}>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            </button>
            <textarea
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendText(); } }}
              rows={1}
              enterKeyHint="send"
              placeholder="Describe the problem…"
              className="max-h-[120px] min-h-12 flex-1 resize-none bg-transparent py-3 text-[16px] leading-6 text-ink outline-none placeholder:text-muted/70"
            />
            <button onClick={() => camRef.current?.click()} disabled={busy} aria-label="Take a photo"
              className="grid h-12 w-11 shrink-0 place-items-center text-forest/70 transition active:scale-90 disabled:opacity-40">
              <CamIcon className="h-[22px] w-[22px]" />
            </button>
          </div>
        )}
        <button
          onClick={() => (rec ? void stopRec() : text.trim() ? sendText() : void startRec())}
          disabled={busy}
          aria-label={rec ? "Send voice note" : text.trim() ? "Send" : "Record a voice note"}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-marigold text-forest-deep shadow-[0_6px_16px_-4px_rgba(201,130,31,0.6)] transition duration-200 active:scale-90 disabled:opacity-50"
        >
          {rec || text.trim() ? <SendIcon /> : <MicIcon />}
        </button>
      </div>

      {/* Location sheet */}
      {mapOpen && (
        <div className="anim-fade absolute inset-0 z-40 flex flex-col justify-end bg-forest-deep/50 md:items-center md:justify-center md:p-6" onClick={() => setMapOpen(false)}>
          <div role="dialog" aria-label="Share location" className="anim-sheet w-full rounded-t-[28px] bg-ivory px-4 pb-[max(env(safe-area-inset-bottom),16px)] pt-3 shadow-2xl md:max-w-[520px] md:rounded-[24px] md:px-5 md:pb-5" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-sand md:hidden" />
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-[26px] leading-none tracking-[-0.02em] text-forest">Where is it?</h3>
              <button onClick={myLocation} className="flex h-9 items-center gap-1.5 rounded-full bg-forest/5 px-3 text-sm font-medium text-forest ring-1 ring-forest/15 transition active:scale-95">
                <PinIcon className="h-4 w-4" /> My location
              </button>
            </div>
            <p className="mb-3 mt-1 text-sm text-muted">Tap the map where the problem is, or pick a spot in Indore.</p>
            <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {SPOTS.map((s) => (
                <button key={s.label} onClick={() => setPickPin(s)}
                  className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-medium transition active:scale-95 ${pickPin?.label === s.label ? "bg-forest text-sand-light" : "bg-sand-light text-forest ring-1 ring-forest/15"}`}>
                  {s.label}
                </button>
              ))}
            </div>
            <PinPicker value={pickPin} onChange={(p) => setPickPin(p)} />
            <button disabled={!pickPin} onClick={() => pickPin && sendPin(pickPin)}
              className="mt-3 h-12 w-full rounded-full bg-forest text-[15px] font-semibold text-sand-light transition active:scale-[0.99] disabled:bg-sand disabled:text-muted">
              {pickPin ? `Send ${pickPin.label ?? "this location"}` : "Tap the map to drop a pin"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Bubble({ m, onFix }: { m: Msg; onFix: (id: string, fixed: boolean) => void }) {
  const mine = m.from === "me";
  const wrap = `anim-rise flex ${mine ? "justify-end" : "justify-start"}`;
  const base = `relative max-w-[82%] rounded-[20px] px-3.5 py-2.5 text-[15px] leading-[1.45] shadow-[0_1px_2px_rgba(20,40,28,0.08)] ${mine ? "rounded-br-md bg-forest text-sand-light" : "rounded-bl-md bg-ivory text-ink ring-1 ring-forest/[0.06]"}`;
  const time = m.at ? <span className={`float-right ml-3 mt-2 text-[10px] ${mine ? "text-sand/60" : "text-muted/80"}`}>{m.at}{mine && " ✓✓"}</span> : null;

  if (m.type === "typing")
    return <div className={wrap}><div className={`${base} flex items-center gap-2.5 text-muted`}><Dots /> Checking your complaint…</div></div>;

  if (m.type === "image")
    return (
      <div className={wrap}>
        <div className={`${base} p-1`}>
          {m.url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={m.url} alt="Your photo" className="max-h-72 rounded-[16px] object-cover" />
            : <div className="px-2.5 py-1.5">Photo</div>}
          <div className="px-1.5">{time}</div>
        </div>
      </div>
    );

  if (m.type === "audio")
    return (
      <div className={wrap}>
        <div className={`${base} w-64`}>
          {m.url ? <audio src={m.url} controls className="h-9 w-full" /> : null}
          <div className="mt-1 text-[12px] text-sand/80">Voice note · {fmtSecs(m.secs)} {time}</div>
        </div>
      </div>
    );

  if (m.type === "location")
    return (
      <div className={wrap}>
        <div className={`${base} w-60 p-1`}>
          <div className="relative h-24 overflow-hidden rounded-[16px] bg-sand">
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[70%]"><PinIcon className="h-8 w-8 text-alert drop-shadow" /></div>
          </div>
          <div className="px-2.5 pb-1 pt-2 text-[14px] font-medium">{m.pin.label ?? "Pinned location"}</div>
          <div className="px-2.5 pb-0.5 text-[11px] tabular-nums text-sand/70">{m.pin.lat.toFixed(4)}, {m.pin.lng.toFixed(4)} {time}</div>
        </div>
      </div>
    );

  if (m.type === "fix")
    return (
      <div className={wrap}>
        <div className="w-[min(86%,340px)] overflow-hidden rounded-[22px] rounded-bl-md bg-ivory ring-1 ring-forest/10">
          {m.afterUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={m.afterUrl} alt="The officer's photo after the fix" className="aspect-[4/3] w-full object-cover" />
            : null}
          <div className="px-4 py-3">
            <div className="text-[16px] font-semibold text-forest">{m.publicId}: the department says it&apos;s fixed</div>
            <p className="mt-1 text-[14px] leading-snug text-ink">Their photo passed our check: same spot, taken after your complaint.{m.reason ? ` ${m.reason}` : ""}</p>
            <p className="mt-2 text-[15px] font-semibold text-ink">Is it really fixed? क्या सच में ठीक हुआ?</p>
            {m.answered ? (
              <p className="mt-2 text-[14px] text-muted">You answered: {m.answered === "yes" ? "Yes, fixed" : "Not fixed"}</p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => onFix(m.publicId, true)} className="press h-11 rounded-full bg-forest text-[15px] font-semibold text-sand-light">Yes, fixed</button>
                <button onClick={() => onFix(m.publicId, false)} className="press h-11 rounded-full bg-sand text-[15px] font-semibold text-forest-deep">Not fixed</button>
              </div>
            )}
          </div>
        </div>
      </div>
    );

  if (m.type === "result") {
    const o = m.out;
    const info = o.category ? CATEGORY_INFO[o.category] : undefined;
    const due = o.slaDueAt ? new Date(o.slaDueAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : null;
    if (o.kind !== "created")
      return <div className={wrap}><div className={`${base} whitespace-pre-line`}>{md(o.reply)}{(o.kind === "duplicate") && <MapLink id={o.publicId} />}{time}</div></div>;
    return (
      <div className={wrap}>
        <div className="w-[min(86%,340px)] overflow-hidden rounded-[22px] rounded-bl-md bg-ivory shadow-[0_10px_30px_-12px_rgba(20,40,28,0.35)] ring-1 ring-forest/10">
          <div className="relative bg-forest px-4 pb-4 pt-3.5 text-sand-light">
            <div className="flex items-center justify-between text-[13px] font-semibold text-sand/80">
              <span>Complaint filed</span><span className="bg-marigold px-2 py-0.5 text-[12px] font-semibold tabular-nums tracking-normal text-forest-deep">{o.publicId}</span>
            </div>
            <div className="mt-2 font-display text-[28px] leading-none tracking-[-0.02em]">{info?.label ?? o.category}</div>
            <div className="mt-1 text-[13px] text-sand/75">{info?.hi}</div>
            {/* ticket notch */}
            <span className="absolute -bottom-2.5 -left-2.5 h-5 w-5 rounded-full bg-sand-light" />
            <span className="absolute -bottom-2.5 -right-2.5 h-5 w-5 rounded-full bg-sand-light" />
          </div>
          <div className="border-t border-dashed border-forest/20 px-4 pb-3 pt-3.5">
            <p className="text-[14px] leading-snug text-ink">{o.reply.split("\n")[1] ?? ""}</p>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 text-[13px]">
              <Fact k="Ward" v={o.wardNo ? `${o.wardNo} · ${o.wardName}` : "—"} />
              <Fact k="Department" v={o.department ?? "—"} />
              <Fact k="Fix by" v={due ?? "—"} />
              <Fact k="Status" v="Open" />
            </dl>
          </div>
          <MapLink id={o.publicId} card />
        </div>
      </div>
    );
  }
  return <div className={wrap}><div className={`${base} whitespace-pre-line`}>{md(m.text)}{time}</div></div>;
}

function MapLink({ id, card }: { id?: string; card?: boolean }) {
  return (
    <Link href={`/map${id ? `?focus=${id}` : ""}`}
      className={card
        ? "flex items-center justify-between border-t border-forest/10 px-4 py-3 text-[14px] font-semibold text-forest transition hover:bg-sand-light/60 active:bg-sand-light"
        : "mt-2 block text-[14px] font-semibold text-forest underline underline-offset-4"}>
      See it on the live map <span aria-hidden>→</span>
    </Link>
  );
}
function Fact({ k, v }: { k: string; v: string }) {
  return <div className="min-w-0"><dt className="text-[12px] text-muted">{k}</dt><dd className="truncate font-medium text-ink">{v}</dd></div>;
}
function AttachBtn({ icon, label, tone, onClick }: { icon: React.ReactNode; label: string; tone: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-2 rounded-2xl py-2.5 transition hover:bg-sand-light active:scale-95">
      <span className={`grid h-13 w-13 place-items-center rounded-2xl text-ivory ${tone}`}>{icon}</span>
      <span className="text-[12px] font-medium text-ink">{label}</span>
    </button>
  );
}
const Dots = () => <span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-forest/40" style={{ animationDelay: `${i * 120}ms` }} />)}</span>;
const MicIcon = () => <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" /></svg>;
const SendIcon = () => <svg viewBox="0 0 24 24" className="h-6 w-6 translate-x-0.5" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" /></svg>;
const CamIcon = ({ className = "h-6 w-6" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>;
const GalleryIcon = () => <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><path d="m4 17 5-5 4 4 3-3 4 4" /><circle cx="15.5" cy="9" r="1.5" /></svg>;
const PinIcon = ({ className = "h-6 w-6" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></svg>;
