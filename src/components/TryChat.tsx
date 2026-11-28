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
  loading: () => <div className="grid h-72 place-items-center bg-sand-light text-sm text-muted">Loading map…</div>,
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
const MENU_SHADOW = "shadow-[0_18px_40px_-14px_rgba(0,0,0,0.45)]"; // taste-skill-ignore: a real overlay menu floats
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
    <div data-ui className="app-screen relative flex h-full flex-col overflow-hidden bg-sand-light text-ink">
      {/* Header: plain bar, wordmark, one status line */}
      <header className="relative z-10 flex items-center gap-3 bg-ivory px-4 pb-3 pt-[max(env(safe-area-inset-top),14px)]">
        <Link href="/" className="-ml-2 grid h-10 w-10 place-items-center text-ink transition hover:bg-sand-light active:scale-95" aria-label="Home">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square"><path d="M15 18l-6-6 6-6" /></svg>
        </Link>
        <div className="min-w-0 flex-1">
          <div className="truncate font-display text-[26px] uppercase leading-[0.9] tracking-[-0.005em]">Nagrik AI</div>
          <div className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] text-muted">
            <span className={`h-2 w-2 shrink-0 ${busy || rec ? "bg-alert" : "bg-ink"}`} />
            {busy ? "Checking your complaint" : rec ? "Listening" : "Indore · replies in seconds"}
          </div>
        </div>
        <AppInstall className="press shrink-0 bg-ink px-3 py-2 text-[13px] font-semibold text-ivory" />
        <button onClick={restart} disabled={busy} className="press shrink-0 bg-sand-light px-3 py-2 text-[13px] font-semibold text-ink transition hover:bg-sand disabled:opacity-40">
          New chat
        </button>
      </header>

      {/* Transcript */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-5 md:px-6">
        <p className="mb-6 text-[13px] text-muted">Test chat. Complaints filed here appear on the public live map.</p>
        <div className="flex flex-col gap-5">
          {msgs.map((m) => <Turn key={m.id} m={m} onFix={answerFix} />)}
        </div>

        {showSamples && (
          <div className="anim-rise mt-8 flex flex-col items-end gap-2" style={{ animationDelay: "250ms" }}>
            <p className="text-[13px] text-muted">Or send one of these</p>
            {SAMPLES.map((s) => (
              <button key={s} onClick={() => sendText(s)}
                className="press max-w-[88%] bg-ivory px-4 py-3 text-left text-[15px] leading-snug text-ink transition hover:bg-sand">
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Attach menu */}
      {attachOpen && (
        <>
          <button aria-label="Close menu" className="anim-fade absolute inset-0 z-20 bg-ink/10" onClick={() => setAttachOpen(false)} />
          <div className={`anim-pop absolute bottom-[calc(72px+env(safe-area-inset-bottom))] left-3 z-30 grid w-[min(330px,calc(100%-24px))] grid-cols-3 gap-px bg-ink ${MENU_SHADOW}`}>
            <AttachBtn label="Camera" onClick={() => camRef.current?.click()} icon={<CamIcon />} />
            <AttachBtn label="Gallery" onClick={() => galRef.current?.click()} icon={<GalleryIcon />} />
            <AttachBtn label="Location" onClick={() => { setAttachOpen(false); setPickPin(draft.current.pin ?? null); setTimeout(() => setMapOpen(true), 60); }} icon={<PinIcon />} />
          </div>
        </>
      )}
      <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ""; }} />
      <input ref={galRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ""; }} />

      {/* Composer */}
      <div className="relative z-10 flex items-end gap-2 bg-ivory px-3 pb-[max(env(safe-area-inset-bottom),12px)] pt-3">
        {rec ? (
          <div className="anim-fade flex h-12 flex-1 items-center gap-3 bg-sand-light px-4">
            <span className="h-2.5 w-2.5 animate-pulse bg-alert" />
            <span className="tabular-nums text-[16px] font-semibold text-ink">{fmtSecs(recSecs)}</span>
            <span className="truncate text-[14px] text-muted">Speak in any language</span>
            <button onClick={() => void stopRec(false)} className="ml-auto text-[14px] font-semibold text-ink underline underline-offset-4 active:opacity-60">Cancel</button>
          </div>
        ) : (
          <div className="flex min-h-12 flex-1 items-end bg-sand-light transition focus-within:bg-sand">
            <button onClick={() => setAttachOpen((o) => !o)} disabled={busy} aria-label="Attach photo or location"
              className={`grid h-12 w-12 shrink-0 place-items-center text-ink transition active:scale-90 disabled:opacity-40 ${attachOpen ? "rotate-45" : ""}`}>
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="square"><path d="M12 5v14M5 12h14" /></svg>
            </button>
            <textarea
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendText(); } }}
              rows={1}
              enterKeyHint="send"
              placeholder="Describe the problem"
              className="max-h-[120px] min-h-12 flex-1 resize-none bg-transparent py-3 text-[16px] leading-6 text-ink outline-none placeholder:text-muted"
            />
            <button onClick={() => camRef.current?.click()} disabled={busy} aria-label="Take a photo"
              className="grid h-12 w-11 shrink-0 place-items-center text-ink transition active:scale-90 disabled:opacity-40">
              <CamIcon className="h-[22px] w-[22px]" />
            </button>
          </div>
        )}
        <button
          onClick={() => (rec ? void stopRec() : text.trim() ? sendText() : void startRec())}
          disabled={busy}
          aria-label={rec ? "Send voice note" : text.trim() ? "Send" : "Record a voice note"}
          className="grid h-12 w-12 shrink-0 place-items-center bg-ink text-ivory transition duration-200 hover:bg-forest-soft active:scale-90 disabled:opacity-40"
        >
          {rec || text.trim() ? <SendIcon /> : <MicIcon />}
        </button>
      </div>

      {/* Location sheet */}
      {mapOpen && (
        <div className="anim-fade absolute inset-0 z-40 flex flex-col justify-end bg-ink/50 md:items-center md:justify-center md:p-6" onClick={() => setMapOpen(false)}>
          <div role="dialog" aria-label="Share location" className="anim-sheet w-full bg-ivory px-4 pb-[max(env(safe-area-inset-bottom),16px)] pt-4 md:max-w-[520px] md:px-5 md:pb-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-[34px] uppercase leading-[0.9]">Where is it?</h3>
              <button onClick={myLocation} className="press flex h-10 items-center gap-1.5 bg-sand-light px-3 text-[14px] font-semibold text-ink transition hover:bg-sand">
                <PinIcon className="h-4 w-4" /> My location
              </button>
            </div>
            <p className="mb-3 mt-2 text-[15px] text-muted">Tap the map where the problem is, or pick a spot in Indore.</p>
            <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {SPOTS.map((s) => (
                <button key={s.label} onClick={() => setPickPin(s)}
                  className={`press h-10 shrink-0 px-3.5 text-[14px] font-semibold transition ${pickPin?.label === s.label ? "bg-ink text-ivory" : "bg-sand-light text-ink hover:bg-sand"}`}>
                  {s.label}
                </button>
              ))}
            </div>
            <PinPicker value={pickPin} onChange={(p) => setPickPin(p)} />
            <button disabled={!pickPin} onClick={() => pickPin && sendPin(pickPin)}
              className="press mt-3 h-12 w-full bg-ink text-[16px] font-semibold text-ivory transition disabled:bg-sand disabled:text-muted">
              {pickPin ? `Send ${pickPin.label ?? "this location"}` : "Tap the map to drop a pin"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* One turn of the transcript. Bot = plain type on white. Citizen = black block, right. */
function Turn({ m, onFix }: { m: Msg; onFix: (id: string, fixed: boolean) => void }) {
  const mine = m.from === "me";
  const row = `anim-rise flex flex-col ${mine ? "items-end" : "items-start"}`;
  const meta = m.at ? <span className="mt-1.5 text-[12px] tabular-nums text-muted">{mine ? "You" : "Nagrik AI"} · {m.at}</span> : null;
  const block = "max-w-[86%] bg-ink px-4 py-3 text-[16px] leading-[1.45] text-ivory";
  const said = "max-w-[92%] whitespace-pre-line text-[17px] leading-[1.5] text-ink md:max-w-[80%]";

  if (m.type === "typing")
    return <div className={row}><div className="flex items-center gap-3 text-[16px] text-muted"><Dots /> Checking your complaint</div></div>;

  if (m.type === "image")
    return (
      <div className={row}>
        {m.url
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={m.url} alt="Your photo" className="max-h-80 w-[min(78%,320px)] bg-sand object-cover" />
          : <div className={block}>Photo sent</div>}
        {meta}
      </div>
    );

  if (m.type === "audio")
    return (
      <div className={row}>
        <div className={`${block} w-[min(78%,300px)]`}>
          {m.url ? <audio src={m.url} controls className="h-9 w-full invert" /> : null}
          <div className="mt-1 text-[13px] text-ivory/70">Voice note · {fmtSecs(m.secs)}</div>
        </div>
        {meta}
      </div>
    );

  if (m.type === "location")
    return (
      <div className={row}>
        <div className="w-[min(78%,300px)] bg-ink text-ivory">
          <div className="relative h-24 bg-forest-soft">
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[70%]"><PinIcon className="h-8 w-8 text-ivory" /></div>
          </div>
          <div className="px-4 pb-3 pt-2.5">
            <div className="text-[16px] font-semibold">{m.pin.label ?? "Pinned location"}</div>
            <div className="text-[13px] tabular-nums text-ivory/70">{m.pin.lat.toFixed(4)}, {m.pin.lng.toFixed(4)}</div>
          </div>
        </div>
        {meta}
      </div>
    );

  if (m.type === "fix")
    return (
      <div className={row}>
        <div className="w-[min(92%,400px)] bg-ivory">
          {m.afterUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={m.afterUrl} alt="The officer's photo after the fix" className="aspect-[4/3] w-full bg-sand object-cover" />
            : null}
          <div className="px-4 py-4">
            <div className="font-display text-[30px] uppercase leading-[0.9]">{m.publicId} marked fixed</div>
            <p className="mt-2 text-[15px] leading-snug">The department&apos;s photo passed our check: same spot, taken after your complaint.{m.reason ? ` ${m.reason}` : ""}</p>
            <p className="mt-3 text-[17px] font-semibold">Is it really fixed? क्या सच में ठीक हुआ?</p>
            {m.answered ? (
              <p className="mt-2 text-[15px] text-muted">You answered: {m.answered === "yes" ? "Yes, fixed" : "Not fixed"}</p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => onFix(m.publicId, true)} className="press h-12 bg-ink text-[16px] font-semibold text-ivory hover:bg-forest-soft">Yes, fixed</button>
                <button onClick={() => onFix(m.publicId, false)} className="press h-12 bg-sand text-[16px] font-semibold text-ink hover:bg-[#d6d6d3]">Not fixed</button>
              </div>
            )}
          </div>
        </div>
        {meta}
      </div>
    );

  if (m.type === "result") {
    const o = m.out;
    const info = o.category ? CATEGORY_INFO[o.category] : undefined;
    const due = o.slaDueAt ? new Date(o.slaDueAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : null;
    if (o.kind !== "created")
      return <div className={row}><div className={said}>{md(o.reply)}{o.kind === "duplicate" && <MapLink id={o.publicId} />}</div>{meta}</div>;
    return (
      <div className={row}>
        {/* The ticket: the complaint's number is the headline */}
        <div className="w-[min(92%,400px)] bg-ink text-ivory">
          <div className="px-4 pb-4 pt-4">
            <div className="text-[13px] text-ivory/70">Complaint filed</div>
            <div className="mt-1 font-display text-[64px] uppercase leading-[0.85] tabular-nums">{o.publicId}</div>
            <div className="mt-3 font-display text-[26px] uppercase leading-[0.95]">{info?.label ?? o.category}</div>
            <div className="text-[14px] text-ivory/70">{info?.hi}</div>
          </div>
          <div className="bg-forest-soft px-4 py-4">
            <p className="text-[15px] leading-snug">{o.reply.split("\n")[1] ?? ""}</p>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-[14px]">
              <Fact k="Ward" v={o.wardNo ? `${o.wardNo} · ${o.wardName}` : o.wardName ?? "—"} />
              <Fact k="Department" v={o.department ?? "—"} />
              <Fact k="Fix by" v={due ?? "—"} />
              <Fact k="Status" v="Open" />
            </dl>
          </div>
          <MapLink id={o.publicId} card />
        </div>
        {meta}
      </div>
    );
  }
  if (mine) return <div className={row}><div className={`${block} whitespace-pre-line`}>{md(m.text)}</div>{meta}</div>;
  return <div className={row}><div className={said}>{md(m.text)}</div>{meta}</div>;
}

function MapLink({ id, card }: { id?: string; card?: boolean }) {
  return (
    <Link href={`/map${id ? `?focus=${id}` : ""}`}
      className={card
        ? "group flex items-center justify-between bg-ivory px-4 py-3.5 text-[15px] font-semibold text-ink transition hover:bg-sand-light"
        : "mt-2 block text-[15px] font-semibold text-ink underline underline-offset-4"}>
      See it on the live map <span aria-hidden className="transition group-hover:translate-x-1">→</span>
    </Link>
  );
}
function Fact({ k, v }: { k: string; v: string }) {
  return <div className="min-w-0"><dt className="text-[13px] text-ivory/65">{k}</dt><dd className="font-semibold leading-snug">{v}</dd></div>;
}
function AttachBtn({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-2 bg-ivory py-4 text-ink transition hover:bg-sand-light active:scale-95">
      {icon}
      <span className="text-[14px] font-semibold">{label}</span>
    </button>
  );
}
const Dots = () => <span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-pulse bg-ink" style={{ animationDelay: `${i * 120}ms` }} />)}</span>;
const MicIcon = () => <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" /></svg>;
const SendIcon = () => <svg viewBox="0 0 24 24" className="h-6 w-6 translate-x-0.5" fill="currentColor"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z" /></svg>;
const CamIcon = ({ className = "h-6 w-6" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>;
const GalleryIcon = () => <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><path d="m4 17 5-5 4 4 3-3 4 4" /><circle cx="15.5" cy="9" r="1.5" /></svg>;
const PinIcon = ({ className = "h-6 w-6" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></svg>;
