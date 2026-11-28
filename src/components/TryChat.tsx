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

  // Where the citizen is in the flow: describe → location → ticket
  const described = msgs.some((m) => m.from === "me" && (m.type === "text" || m.type === "image" || m.type === "audio"));
  const located = msgs.some((m) => m.type === "location");
  const filed = msgs.some((m) => m.type === "result" && m.out.kind === "created");
  const stepNow = filed ? 3 : !described ? 0 : !located ? 1 : 2;
  const STEPS = [
    ["Describe the problem", "Photo, voice note or text"],
    ["Share the location", "Tap ＋ → Share location"],
    ["Get your ticket", busy ? "Filing it now…" : "Ward, department and fix-by time"],
  ] as const;
  const empty = msgs.length === 1 && !busy && !rec;

  const composer = (
    <div className="w-full">
      <div className="flex min-h-[56px] items-end gap-1 rounded-[28px] border border-[#e5e5e5] bg-white p-2 shadow-[0_4px_20px_-6px_rgba(0,0,0,0.12)] transition focus-within:border-[#cfcfcf]">
        {rec ? (
          <div className="anim-fade flex h-10 flex-1 items-center gap-3 pl-3">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#d9461f]" />
            <span className="tabular-nums text-[15px] font-medium">{fmtSecs(recSecs)}</span>
            <span className="truncate text-[14px] text-[#5d5d5d]">Speak in any language</span>
            <button onClick={() => void stopRec(false)} className="ml-auto rounded-full px-3 py-1.5 text-[14px] font-medium transition hover:bg-[#f4f4f4]">Cancel</button>
          </div>
        ) : (
          <>
            <button onClick={() => setAttachOpen((o) => !o)} disabled={busy} aria-label="Attach photo or location"
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#0d0d0d] transition hover:bg-[#f4f4f4] active:scale-90 disabled:opacity-40 ${attachOpen ? "rotate-45 bg-[#f4f4f4]" : ""}`}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
            </button>
            <textarea
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendText(); } }}
              rows={1}
              enterKeyHint="send"
              placeholder={stepNow === 1 ? "Tap ＋ to share the location" : "Describe the problem"}
              className="max-h-[160px] min-h-10 flex-1 resize-none bg-transparent px-1 py-2 text-[16px] leading-6 text-[#0d0d0d] outline-none placeholder:text-[#8f8f8f]"
            />
            <button onClick={() => camRef.current?.click()} disabled={busy} aria-label="Take a photo"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#0d0d0d] transition hover:bg-[#f4f4f4] active:scale-90 disabled:opacity-40">
              <CamIcon className="h-5 w-5" />
            </button>
          </>
        )}
        <button
          onClick={() => (rec ? void stopRec() : text.trim() ? sendText() : void startRec())}
          disabled={busy}
          aria-label={rec ? "Send voice note" : text.trim() ? "Send" : "Record a voice note"}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#0d0d0d] text-white transition duration-200 hover:bg-[#2f2f2f] active:scale-90 disabled:bg-[#d7d7d7]"
        >
          {rec || text.trim() ? <SendIcon /> : <MicIcon />}
        </button>
      </div>
    </div>
  );

  const samples = (
    <div className="flex flex-wrap justify-center gap-2">
      {SAMPLES.map((s) => (
        <button key={s} onClick={() => sendText(s)}
          className="rounded-full border border-[#e5e5e5] bg-white px-4 py-2 text-left text-[14px] leading-snug text-[#3d3d3d] transition hover:bg-[#f4f4f4] active:scale-[0.98]">
          {s}
        </button>
      ))}
    </div>
  );

  return (
    <div data-ui className="gpt app-screen relative flex h-full overflow-hidden bg-white text-[#0d0d0d]">
      {/* Sidebar (laptops): who this is, and where you are in the 3 steps */}
      <aside className="hidden w-[272px] shrink-0 flex-col bg-[#f9f9f9] p-3 lg:flex">
        <Link href="/" className="flex items-center gap-2.5 rounded-lg px-2 py-2 transition hover:bg-[#ececec]">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0d0d0d] text-[14px] font-semibold text-white">न</span>
          <span className="text-[16px] font-semibold">Nagrik AI</span>
        </Link>
        <button onClick={restart} disabled={busy} className="mt-2 flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[15px] transition hover:bg-[#ececec] disabled:opacity-40">
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
          New complaint
        </button>

        <div className="mt-6 px-3 text-[13px] font-medium text-[#8f8f8f]">Your complaint</div>
        <ol className="mt-2 grid gap-1">
          {STEPS.map(([t, d], i) => {
            const done = i < stepNow || (i === 2 && filed);
            const now = i === stepNow && !filed;
            return (
              <li key={t} className={`flex gap-3 rounded-lg px-3 py-2.5 ${now ? "bg-[#ececec]" : ""}`}>
                <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-semibold ${done ? "bg-[#10a37f] text-white" : now ? "bg-[#0d0d0d] text-white" : "bg-[#e5e5e5] text-[#5d5d5d]"}`}>
                  {done ? <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block text-[14.5px] ${now ? "font-semibold" : done ? "text-[#5d5d5d]" : "text-[#5d5d5d]"}`}>{t}</span>
                  <span className="block text-[13px] text-[#8f8f8f]">{d}</span>
                </span>
              </li>
            );
          })}
        </ol>

        <div className="mt-auto grid gap-1">
          <Link href="/map" className="rounded-lg px-3 py-2.5 text-[14.5px] transition hover:bg-[#ececec]">See the live map</Link>
          <Link href="/" className="rounded-lg px-3 py-2.5 text-[14.5px] transition hover:bg-[#ececec]">About Nagrik AI</Link>
          <p className="px-3 pb-1 pt-2 text-[12.5px] leading-snug text-[#8f8f8f]">Test chat. Complaints filed here appear on the public live map.</p>
        </div>
      </aside>

      {/* Main */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="relative z-10 flex items-center gap-2 bg-white px-3 pb-2 pt-[max(env(safe-area-inset-top),10px)] lg:px-5">
          <Link href="/" className="grid h-10 w-10 place-items-center rounded-full text-[#0d0d0d] transition hover:bg-[#f4f4f4] active:scale-95 lg:hidden" aria-label="Home">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          </Link>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[17px] font-semibold leading-tight">Report a civic problem</div>
            <div className="flex items-center gap-1.5 truncate text-[13px] text-[#5d5d5d]">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${busy || rec ? "bg-[#d9461f]" : "bg-[#10a37f]"}`} />
              {busy ? "Checking your complaint…" : rec ? "Listening…" : "Nagrik AI · Indore · replies in seconds"}
            </div>
          </div>
          <AppInstall className="shrink-0 rounded-full bg-[#0d0d0d] px-3.5 py-2 text-[13px] font-medium text-white transition hover:bg-[#2f2f2f] active:scale-95" />
          <button onClick={restart} disabled={busy} className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#e5e5e5] px-3.5 py-2 text-[13px] font-medium transition hover:bg-[#f4f4f4] active:scale-95 disabled:opacity-40 lg:hidden">
            New
          </button>
        </header>

        {/* Phone: the 3 steps as a slim bar */}
        <div className="flex gap-1.5 px-4 pb-2 lg:hidden" aria-label={`Step ${Math.min(stepNow + 1, 3)} of 3`}>
          {STEPS.map(([t], i) => {
            const done = i < stepNow || (i === 2 && filed);
            return (
              <div key={t} className="min-w-0 flex-1">
                <div className={`h-1 rounded-full ${done ? "bg-[#10a37f]" : i === stepNow ? "bg-[#0d0d0d]" : "bg-[#e5e5e5]"}`} />
                <div className={`mt-1 truncate text-[11.5px] ${i === stepNow && !filed ? "font-medium text-[#0d0d0d]" : "text-[#8f8f8f]"}`}>{t}</div>
              </div>
            );
          })}
        </div>

        {empty ? (
          /* First second: one question, one box, examples */
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 pb-10">
            <div className="w-full max-w-[720px] text-center">
              <h1 className="text-[clamp(26px,4vw,34px)] font-semibold tracking-[-0.02em]">What&apos;s the problem?</h1>
              <p className="mt-2 text-[16px] text-[#5d5d5d]">Send a photo, a voice note or a message. Then share where it is.</p>
              <p className="mt-0.5 text-[15px] text-[#8f8f8f]">फोटो, वॉइस नोट या मैसेज भेजें, फिर लोकेशन शेयर करें।</p>
              <div className="mt-8">{composer}</div>
              <p className="mb-3 mt-8 text-[13px] font-medium text-[#8f8f8f]">Or try an example</p>
              {samples}
            </div>
          </div>
        ) : (
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain">
              <div className="mx-auto w-full max-w-[760px] px-4 pb-8 pt-4 md:px-6">
                <div className="flex flex-col gap-6">
                  {msgs.map((m) => <Turn key={m.id} m={m} onFix={answerFix} />)}
                </div>
              </div>
            </div>
            <div className="relative z-10 bg-white px-3 pb-[max(env(safe-area-inset-bottom),10px)] pt-1 md:px-6">
              <div className="mx-auto w-full max-w-[760px]">
                {composer}
                <p className="py-2 text-center text-[12px] text-[#8f8f8f]">The AI can be wrong. Unsure cases ask you, and flagged fixes go to a person.</p>
              </div>
            </div>
          </>
        )}

        {/* Attach menu */}
        {attachOpen && (
          <>
            <button aria-label="Close menu" className="anim-fade absolute inset-0 z-20" onClick={() => setAttachOpen(false)} />
            <div className={`anim-pop absolute left-1/2 z-30 w-[min(720px,calc(100%-24px))] -translate-x-1/2 ${empty ? "top-[calc(50%+40px)]" : "bottom-[calc(92px+env(safe-area-inset-bottom))]"}`}>
              <div className="w-[230px] rounded-2xl border border-[#e5e5e5] bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.18)]">
                <AttachBtn label="Take a photo" onClick={() => camRef.current?.click()} icon={<CamIcon className="h-5 w-5" />} />
                <AttachBtn label="Photo from gallery" onClick={() => galRef.current?.click()} icon={<GalleryIcon />} />
                <AttachBtn label="Share location" onClick={() => { setAttachOpen(false); setPickPin(draft.current.pin ?? null); setTimeout(() => setMapOpen(true), 60); }} icon={<PinIcon className="h-5 w-5" />} />
              </div>
            </div>
          </>
        )}
        <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ""; }} />
        <input ref={galRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ""; }} />
      </div>

      {/* Location sheet */}
      {mapOpen && (
        <div className="anim-fade absolute inset-0 z-40 flex flex-col justify-end bg-black/40 md:items-center md:justify-center md:p-6" onClick={() => setMapOpen(false)}>
          <div role="dialog" aria-label="Share location" className="anim-sheet w-full rounded-t-[28px] bg-white px-4 pb-[max(env(safe-area-inset-bottom),16px)] pt-3 md:max-w-[520px] md:rounded-[28px] md:px-5 md:pb-5 md:pt-5" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#e5e5e5] md:hidden" />
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[20px] font-semibold">Where is it?</h3>
              <button onClick={myLocation} className="flex h-9 items-center gap-1.5 rounded-full border border-[#e5e5e5] px-3.5 text-[14px] font-medium transition hover:bg-[#f4f4f4] active:scale-95">
                <PinIcon className="h-4 w-4" /> My location
              </button>
            </div>
            <p className="mb-3 mt-1 text-[14px] text-[#5d5d5d]">Tap the map where the problem is, or pick a spot in Indore.</p>
            <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {SPOTS.map((s) => (
                <button key={s.label} onClick={() => setPickPin(s)}
                  className={`h-9 shrink-0 rounded-full px-3.5 text-[14px] font-medium transition active:scale-95 ${pickPin?.label === s.label ? "bg-[#0d0d0d] text-white" : "border border-[#e5e5e5] hover:bg-[#f4f4f4]"}`}>
                  {s.label}
                </button>
              ))}
            </div>
            <div className="overflow-hidden rounded-2xl"><PinPicker value={pickPin} onChange={(p) => setPickPin(p)} /></div>
            <button disabled={!pickPin} onClick={() => pickPin && sendPin(pickPin)}
              className="mt-3 h-12 w-full rounded-full bg-[#0d0d0d] text-[15px] font-medium text-white transition hover:bg-[#2f2f2f] active:scale-[0.99] disabled:bg-[#e5e5e5] disabled:text-[#8f8f8f]">
              {pickPin ? `Send ${pickPin.label ?? "this location"}` : "Tap the map to drop a pin"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* One message. The citizen's in a soft grey rounded bubble on the right; the bot's as clean text on the left. */
function Turn({ m, onFix }: { m: Msg; onFix: (id: string, fixed: boolean) => void }) {
  const mine = m.from === "me";
  const row = `anim-rise flex ${mine ? "justify-end" : "justify-start gap-3"}`;
  const bubble = "max-w-[80%] rounded-[24px] bg-[#f4f4f4] px-5 py-2.5 text-[16px] leading-[1.55] text-[#0d0d0d]";
  const avatar = <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#e5e5e5] text-[13px] font-semibold">न</span>;
  const said = "min-w-0 max-w-[88%] whitespace-pre-line pt-1 text-[16px] leading-[1.65] text-[#0d0d0d]";

  if (m.type === "typing")
    return <div className={row}>{avatar}<div className="flex items-center gap-2 pt-2 text-[15px] text-[#5d5d5d]"><span className="h-3 w-3 animate-pulse rounded-full bg-[#0d0d0d]" /> Checking your complaint…</div></div>;

  if (m.type === "image")
    return (
      <div className={row}>
        {m.url
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={m.url} alt="Your photo" className="max-h-80 w-[min(70%,300px)] rounded-[20px] bg-[#f4f4f4] object-cover" />
          : <div className={bubble}>Photo sent</div>}
      </div>
    );

  if (m.type === "audio")
    return (
      <div className={row}>
        <div className={`${bubble} w-[min(78%,300px)] px-3 py-2.5`}>
          {m.url ? <audio src={m.url} controls className="h-9 w-full" /> : null}
          <div className="mt-1 px-2 text-[13px] text-[#5d5d5d]">Voice note · {fmtSecs(m.secs)}</div>
        </div>
      </div>
    );

  if (m.type === "location")
    return (
      <div className={row}>
        <div className="w-[min(78%,280px)] overflow-hidden rounded-[20px] bg-[#f4f4f4]">
          <div className="relative h-24 bg-[#e9e9e9]">
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[70%]"><PinIcon className="h-8 w-8 text-[#0d0d0d]" /></div>
          </div>
          <div className="px-4 pb-3 pt-2.5">
            <div className="text-[15px] font-semibold">{m.pin.label ?? "Pinned location"}</div>
            <div className="text-[13px] tabular-nums text-[#5d5d5d]">{m.pin.lat.toFixed(4)}, {m.pin.lng.toFixed(4)}</div>
          </div>
        </div>
      </div>
    );

  if (m.type === "fix")
    return (
      <div className={row}>
        {avatar}
        <div className="w-[min(88%,420px)] overflow-hidden rounded-[24px] border border-[#e5e5e5] bg-white">
          {m.afterUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={m.afterUrl} alt="The officer's photo after the fix" className="aspect-[4/3] w-full bg-[#f4f4f4] object-cover" />
            : null}
          <div className="p-5">
            <div className="text-[18px] font-semibold">{m.publicId} is marked fixed</div>
            <p className="mt-1.5 text-[15px] leading-relaxed text-[#3d3d3d]">The department&apos;s photo passed our check: same spot, taken after your complaint.{m.reason ? ` ${m.reason}` : ""}</p>
            <p className="mt-3 text-[16px] font-semibold">Is it really fixed? क्या सच में ठीक हुआ?</p>
            {m.answered ? (
              <p className="mt-2 text-[15px] text-[#5d5d5d]">You answered: {m.answered === "yes" ? "Yes, fixed" : "Not fixed"}</p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button onClick={() => onFix(m.publicId, true)} className="h-11 rounded-full bg-[#0d0d0d] text-[15px] font-medium text-white transition hover:bg-[#2f2f2f] active:scale-[0.98]">Yes, fixed</button>
                <button onClick={() => onFix(m.publicId, false)} className="h-11 rounded-full border border-[#e5e5e5] text-[15px] font-medium transition hover:bg-[#f4f4f4] active:scale-[0.98]">Not fixed</button>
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
      return <div className={row}>{avatar}<div className={said}>{md(o.reply)}{o.kind === "duplicate" && <MapLink id={o.publicId} />}</div></div>;
    return (
      <div className={row}>
        {avatar}
        <div className="min-w-0 flex-1">
          <p className="pt-1 text-[16px] leading-[1.65]">Your complaint is filed. Here&apos;s your ticket.</p>
          <div className="mt-3 w-full max-w-[460px] overflow-hidden rounded-[24px] border border-[#e5e5e5] bg-white">
            <div className="flex items-start justify-between gap-3 p-5">
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-[#5d5d5d]">Complaint</div>
                <div className="text-[30px] font-semibold leading-tight tracking-[-0.01em] tabular-nums">{o.publicId}</div>
              </div>
              <span className="mt-1 shrink-0 rounded-full bg-[#e7f6f0] px-3 py-1 text-[13px] font-medium text-[#0b7a5c]">Open</span>
            </div>
            <div className="px-5">
              <div className="text-[17px] font-semibold">{info?.label ?? o.category} <span className="font-normal text-[#5d5d5d]">· {info?.hi}</span></div>
              <p className="mt-1 text-[15px] leading-relaxed text-[#3d3d3d]">{o.reply.split("\n")[1] ?? ""}</p>
            </div>
            <dl className="m-3 mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-[18px] bg-[#f7f7f7] p-4 text-[14px]">
              <Fact k="Ward" v={o.wardNo ? `${o.wardNo} · ${o.wardName}` : o.wardName ?? "—"} />
              <Fact k="Department" v={o.department ?? "—"} />
              <Fact k="Fix by" v={due ?? "—"} />
              <Fact k="Updates" v="Here and on the map" />
            </dl>
            <MapLink id={o.publicId} card />
          </div>
        </div>
      </div>
    );
  }
  if (mine) return <div className={row}><div className={`${bubble} whitespace-pre-line`}>{md(m.text)}</div></div>;
  return <div className={row}>{avatar}<div className={said}>{md(m.text)}</div></div>;
}

function MapLink({ id, card }: { id?: string; card?: boolean }) {
  return (
    <Link href={`/map${id ? `?focus=${id}` : ""}`}
      className={card
        ? "group mx-3 mb-3 flex h-11 items-center justify-center gap-1.5 rounded-full border border-[#e5e5e5] text-[15px] font-medium transition hover:bg-[#f4f4f4]"
        : "mt-2 inline-flex items-center gap-1 rounded-full border border-[#e5e5e5] px-3.5 py-1.5 text-[14px] font-medium transition hover:bg-[#f4f4f4]"}>
      See it on the live map <span aria-hidden className="transition group-hover:translate-x-0.5">→</span>
    </Link>
  );
}
function Fact({ k, v }: { k: string; v: string }) {
  return <div className="min-w-0"><dt className="text-[12.5px] text-[#5d5d5d]">{k}</dt><dd className="font-medium leading-snug">{v}</dd></div>;
}
function AttachBtn({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14.5px] font-medium transition hover:bg-[#f4f4f4] active:scale-[0.98]">
      {icon}
      {label}
    </button>
  );
}
const MicIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" /></svg>;
const SendIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>;
const CamIcon = ({ className = "h-6 w-6" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>;
const GalleryIcon = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><path d="m4 17 5-5 4 4 3-3 4 4" /><circle cx="15.5" cy="9" r="1.5" /></svg>;
const PinIcon = ({ className = "h-6 w-6" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></svg>;
