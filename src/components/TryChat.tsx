"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { shrinkImage, startWavRecording, type WavRecorder } from "@/lib/wav";
import AppInstall from "@/components/AppInstall";
import LocationSheet, { type LocationMode } from "@/components/LocationSheet";
import { CATEGORY_INFO } from "@/lib/categories";
import { useBackToClose } from "@/lib/useBackToClose";
import { useAppLock } from "@/lib/useAppLock";
import { waLink } from "@/lib/whatsapp";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import { buildFixForm } from "@/lib/fixFormClient";
import type { Channel } from "@/data/authorities";


type Pin = { lat: number; lng: number; label?: string };
type Outcome = { kind: string; reply: string; confirmToken?: string; publicId?: string; category?: string; department?: string | null; wardNo?: number | null; wardName?: string | null; slaDueAt?: string | null; error?: string;
  authority?: string | null; address?: string | null; filedAt?: string; summary?: string; description?: string; test?: boolean; status?: string;
  escalation?: string | null; channels?: Channel[]; handoffUrl?: string | null; officialTarget?: boolean; urgent?: boolean };
type Understood = { kind: "smalltalk" | "emergency" | "not_civic" | "complaint"; reply: string; signed?: string; error?: string; urgent?: boolean };
type Msg = { id: number; at?: string } & (
  | { from: "bot"; type: "text"; text: string }
  | { from: "bot"; type: "typing"; label?: string }
  | { from: "bot"; type: "result"; out: Outcome }
  | { from: "bot"; type: "fix"; publicId: string; afterUrl: string | null; reason: string; answered?: "yes" | "no" }
  | { from: "bot"; type: "escalate"; publicId: string; escalation: string | null; url: string }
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
const SAMPLES = [
  "Rajwada ke paas 3 din se kachra pada hai, badbu aa rahi hai",
  "हमारी गली की स्ट्रीट लाइट एक हफ्ते से बंद है",
  "Big pothole near the bus stop, two bikes slipped today",
];
const WELCOME =
  "Namaste! I'm Nagrik AI. I work anywhere in India (ward-level in Indore).\nSend a *photo*, *voice note* or *message* about the problem, then share the *location*.\n\nनमस्ते! मैं नागरिक AI हूँ, पूरे भारत के लिए।\nसमस्या की *फोटो*, *वॉइस नोट* या *मैसेज* भेजें, फिर *लोकेशन* शेयर करें।";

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
  const [locMode, setLocMode] = useState<LocationMode | null>(null);
  const [rec, setRec] = useState<WavRecorder | null>(null);
  const [recSecs, setRecSecs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false); // the bot has read the problem and is waiting for the place
  const [urgent, setUrgent] = useState(false); // danger to people: 4-hour target, call buttons, urgent message
  const urgentRef = useRef(false);
  useEffect(() => { urgentRef.current = urgent; }, [urgent]);
  useAppLock();

  const seq = useRef(Math.max(...msgs.map((m) => m.id)) + 1);
  const draft = useRef<{ image?: Blob; audio?: Blob; text: string[]; pin?: Pin; signed?: string }>({ text: [] });
  const recRef = useRef<WavRecorder | null>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const closeAttach = useCallback(() => setAttachOpen(false), []);
  const closeMap = useCallback(() => setLocMode(null), []);
  useBackToClose(attachOpen, closeAttach);
  useBackToClose(locMode !== null, closeMap);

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

  const contentForm = (d: typeof draft.current) => {
    const fd = new FormData();
    if (d.image) fd.append("image", d.image, "photo.jpg");
    if (d.audio) fd.append("audio", d.audio, "voice.wav");
    if (d.text.length) fd.append("text", d.text.join("\n"));
    return fd;
  };
  const showTyping = (label: string) => {
    const id = seq.current++;
    setMsgs((xs) => [...xs, { id, from: "bot", type: "typing", label }]);
    return (m?: NewMsg) => setMsgs((xs) => {
      const rest = xs.filter((x) => x.id !== id);
      return m ? [...rest, { ...m, id: seq.current++, at: clock() } as Msg] : rest;
    });
  };

  // Read what was sent (text, photo, voice) BEFORE asking where. Greetings and non-problems are answered as such.
  const understandDraft = async () => {
    const d = draft.current;
    setBusy(true);
    const done = showTyping(d.image ? "Looking at your photo…" : d.audio ? "Listening to your voice note…" : "Reading your message…");
    let u: Understood | null = null;
    try {
      const res = await fetch("/api/understand", { method: "POST", body: contentForm(d) });
      u = await res.json();
      if (!res.ok || u!.error) throw new Error(u!.error || String(res.status));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      done({ from: "bot", type: "text", text: /Too many/.test(msg) ? msg : "I couldn't read that just now (the AI is busy). Please send it again in a few seconds." });
      draft.current = { text: [], pin: d.pin };
      setBusy(false);
      return;
    }
    setBusy(false);
    if (u!.kind === "complaint") {
      d.signed = u!.signed;
      if (u!.urgent) setUrgent(true);
      setReady(true);
      done({ from: "bot", type: "text", text: d.pin ? u!.reply.replace(/\nNow tell me \*where\* it is\.$/, "") : `${u!.reply}\nUse one of the buttons below: your current location, an address, or the map.` });
      if (d.pin) void file();
    } else {
      // Nothing to file: forget this content so "yo" or a selfie never becomes a complaint.
      draft.current = { text: [], pin: d.pin };
      setReady(false);
      done({ from: "bot", type: "text", text: u!.reply });
    }
  };

  const next = () => {
    if (hasContent()) { draft.current.signed = undefined; return void understandDraft(); }
    if (draft.current.pin) botSay("Got your location. Now send a *photo*, *voice note* or *message* about the problem.");
  };
  const placeAdded = () => {
    if (hasContent() && draft.current.signed) return void file();
    if (hasContent()) return void understandDraft();
    botSay("Got your location. Now send a *photo*, *voice note* or *message* about the problem.");
  };

  const file = async () => {
    const d = draft.current;
    draft.current = { text: [] };
    setBusy(true);
    const typingId = seq.current++;
    setMsgs((xs) => [...xs, { id: typingId, from: "bot", type: "typing", label: "Filing your complaint…" }]);
    try {
      const fd = contentForm(d);
      if (d.signed) fd.append("signed", d.signed);
      if (urgentRef.current) fd.append("urgent", "1");
      fd.append("lat", String(d.pin!.lat));
      fd.append("lng", String(d.pin!.lng));
      const res = await fetch("/api/complaints", { method: "POST", body: fd });
      const out: Outcome = await res.json();
      if (!res.ok || out.error) throw new Error(out.error || String(res.status));
      if (out.publicId && out.confirmToken) saveToken(out.publicId, out.confirmToken);
      if (out.kind === "created") { setReady(false); setUrgent(false); }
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
      const escalated = new Set(msgs.filter((m) => m.type === "escalate").map((m) => (m as { publicId: string }).publicId));
      for (const [id, token] of Object.entries(tokens)) {
        if (asked.has(id)) continue;
        const r = await fetch(`/api/complaints/${id}/status?token=${encodeURIComponent(token)}`, { cache: "no-store" }).catch(() => null);
        const d = r && r.ok ? await r.json() : null;
        if (alive && d?.overdue && d.escalate && !escalated.has(id)) {
          setMsgs((xs) => xs.some((m) => m.type === "escalate" && m.publicId === id) ? xs
            : [...xs, { id: seq.current++, at: clock(), from: "bot", type: "escalate", publicId: id, escalation: d.escalate.escalation, url: d.escalate.url }]);
        }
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

  // The citizen's own "it's fixed" photo: checked by the bot (AI before/after, time, reuse, place if the photo has GPS).
  const afterPhoto = async (id: string, f?: File) => {
    const token = readTokens()[id];
    if (!f || !token || busy) return;
    const blob = await shrinkImage(f);
    push({ from: "me", type: "image", url: URL.createObjectURL(blob) });
    setBusy(true);
    const done = showTyping("Checking your after photo…");
    try {
      const fd = await buildFixForm(f); // EXIF + location from the original file
      fd.set("photo", blob, "after.jpg");
      fd.append("token", token);
      const r = await fetch(`/api/complaints/${id}/citizen-fix`, { method: "POST", body: fd });
      const d = await r.json();
      if (!r.ok && !d.ok) throw new Error(d.error === "already_closed" ? `${id} is already closed. 🎉` : d.error ?? "failed");
      done({ from: "bot", type: "text", text: d.fixed
        ? `✅ Checked: ${id} looks fixed in your photo (${d.aiReason}). It's now *closed*. Thank you!`
        : `🔍 ${id} is still open: ${(d.reasons ?? []).join(" ")}\nIf it really is fixed, send a clearer photo from the same spot.` });
    } catch (e) {
      done({ from: "bot", type: "text", text: e instanceof Error && /closed/.test(e.message) ? e.message : "Sorry, I couldn't check that photo. Please try again." });
    } finally { setBusy(false); }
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
    setLocMode(null);
    push({ from: "me", type: "location", pin: p });
    draft.current.pin = p;
    placeAdded();
  };
  const restart = () => {
    if (busy) return;
    draft.current = { text: [] };
    setReady(false);
    setUrgent(false);
    seq.current = 2;
    setMsgs(welcome());
  };

  // Where the citizen is in the flow: describe → location → ticket
  const described = ready;
  const located = msgs.some((m) => m.type === "location");
  const filed = msgs.some((m) => m.type === "result" && m.out.kind === "created");
  // A second complaint in the same chat starts the steps again (ready = the bot has read a new problem).
  const stepNow = described ? (busy ? 2 : 1) : filed ? 3 : located && busy ? 2 : 0;
  const STEPS = [
    ["Describe the problem", "Photo, voice note or text"],
    ["Share the location", "Current location, address or map"],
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
              placeholder={stepNow === 1 ? "Add more details (optional)" : "Describe the problem"}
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
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#12372A] text-white transition duration-200 hover:bg-[#1E4D3B] active:scale-90 disabled:bg-[#d7d7d7]"
        >
          {rec || text.trim() ? <SendIcon /> : <MicIcon />}
        </button>
      </div>
    </div>
  );

  const urgentToggle = (
    <button onClick={() => setUrgent((u) => !u)} aria-pressed={urgent} disabled={busy}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-medium transition active:scale-95 ${urgent ? "bg-[#d92d20] text-white" : "border border-[#f3c9bd] bg-[#fff6f3] text-[#b42318] hover:bg-[#ffece6]"}`}>
      🚨 {urgent ? "Urgent: on (4-hour target)" : "Urgent? Danger to people"}
    </button>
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
      <aside className="hidden w-[272px] shrink-0 flex-col bg-[#F4F6F1] p-3 lg:flex">
        <Link href="/" className="flex items-center gap-2.5 rounded-lg px-2 py-2 transition hover:bg-[#E8EDE3]">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#12372A] text-[14px] font-semibold text-white">न</span>
          <span className="font-pixel text-[18px] font-bold">NAGRIK AI</span>
        </Link>
        <button onClick={restart} disabled={busy} className="mt-2 flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-[15px] transition hover:bg-[#E8EDE3] disabled:opacity-40">
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
          New complaint
        </button>

        <div className="mt-6 px-3 text-[13px] font-medium text-[#8f8f8f]">Your complaint</div>
        <ol className="mt-2 grid gap-1">
          {STEPS.map(([t, d], i) => {
            const done = i < stepNow || (i === 2 && filed);
            const now = i === stepNow && !filed;
            return (
              <li key={t} className={`flex gap-3 rounded-lg px-3 py-2.5 ${now ? "bg-[#E8EDE3]" : ""}`}>
                <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-semibold ${done ? "bg-[#5E9A2A] text-white" : now ? "bg-[#12372A] text-white" : "bg-[#e5e5e5] text-[#5d5d5d]"}`}>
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
          <Link href="/map" className="rounded-lg px-3 py-2.5 text-[14.5px] transition hover:bg-[#E8EDE3]">See the live map</Link>
          <Link href="/" className="rounded-lg px-3 py-2.5 text-[14.5px] transition hover:bg-[#E8EDE3]">About Nagrik AI</Link>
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
            <div className="font-pixel truncate text-[19px] font-bold leading-tight">Report a civic problem</div>
            <div className="flex items-center gap-1.5 truncate text-[13px] text-[#5d5d5d]">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${busy || rec ? "bg-[#d9461f]" : "bg-[#5E9A2A]"}`} />
              {busy ? "Reading…" : rec ? "Listening…" : "Nagrik AI · anywhere in India · replies in seconds"}
            </div>
          </div>
          <a href={waLink()} target="_blank" rel="noopener noreferrer" aria-label="Continue on WhatsApp" title="Continue on WhatsApp"
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#25d366] px-3 py-2 text-[13px] font-medium text-[#0b3d1f] transition hover:bg-[#1fbe5b] active:scale-95">
            <WhatsAppIcon className="h-4 w-4" /><span className="hidden sm:inline">WhatsApp</span>
          </a>
          <AppInstall className="shrink-0 rounded-full bg-[#12372A] px-3.5 py-2 text-[13px] font-medium text-white transition hover:bg-[#1E4D3B] active:scale-95" />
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
                <div className={`h-1 rounded-full ${done ? "bg-[#5E9A2A]" : i === stepNow ? "bg-[#12372A]" : "bg-[#e5e5e5]"}`} />
                <div className={`mt-1 truncate text-[11.5px] ${i === stepNow && !filed ? "font-medium text-[#0d0d0d]" : "text-[#8f8f8f]"}`}>{t}</div>
              </div>
            );
          })}
        </div>

        {empty ? (
          /* First second: one question, one box, examples */
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 pb-10">
            <div className="w-full max-w-[720px] text-center">
              <h1 className="font-pixel text-[clamp(30px,4.6vw,42px)] font-bold">What&apos;s the problem?</h1>
              <p className="mt-2 text-[16px] text-[#5d5d5d]">Send a photo, a voice note or a message. Then share where it is.</p>
              <p className="mt-0.5 text-[15px] text-[#8f8f8f]">फोटो, वॉइस नोट या मैसेज भेजें, फिर लोकेशन शेयर करें।</p>
              <div className="mt-8">{composer}</div>
              <div className="mt-3">{urgentToggle}</div>
              <p className="mb-3 mt-8 text-[13px] font-medium text-[#8f8f8f]">Or try an example</p>
              {samples}
              <a href={waLink()} target="_blank" rel="noopener noreferrer"
                className="mt-8 inline-flex items-center gap-2 rounded-full border border-[#e5e5e5] px-4 py-2.5 text-[14.5px] font-medium transition hover:bg-[#f4f4f4]">
                <WhatsAppIcon className="h-[18px] w-[18px] text-[#25d366]" /> Prefer WhatsApp? Report it there
              </a>
            </div>
          </div>
        ) : (
          <>
            <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain">
              <div className="mx-auto w-full max-w-[760px] px-4 pb-8 pt-4 md:px-6">
                <div className="flex flex-col gap-6">
                  {msgs.map((m) => <Turn key={m.id} m={m} onFix={answerFix} onAfter={afterPhoto} />)}
                </div>
              </div>
            </div>
            <div className="relative z-10 bg-white px-3 pb-[max(env(safe-area-inset-bottom),10px)] pt-1 md:px-6">
              <div className="mx-auto w-full max-w-[760px]">
                {(stepNow <= 1 || ready) && !rec && (
                  <div className="mb-2 flex items-center gap-2">
                    {urgentToggle}
                    {urgent && <a href="tel:112" className="inline-flex h-9 items-center rounded-full bg-[#12372A] px-3.5 text-[13.5px] font-medium text-white">Call 112</a>}
                  </div>
                )}
                {stepNow === 1 && !busy && !rec && (
                  <div className="anim-rise mb-2.5">
                    <p className="mb-2 text-[13px] font-medium text-[#5d5d5d]">Where is the problem? Tap one:</p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {([["locate", "Use my current location", "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3"], ["search", "Type an address", "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-3.5-3.5"], ["map", "Pick on the map", "M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21Z"]] as const).map(([m, label, d], i) => (
                        <button key={m} onClick={() => setLocMode(m)}
                          className={`flex h-12 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-medium transition active:scale-[0.98] ${i === 0 ? "bg-[#12372A] text-white hover:bg-[#1E4D3B]" : "border border-[#e5e5e5] bg-white hover:bg-[#f4f4f4]"}`}>
                          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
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
                <AttachBtn label="Share location" onClick={() => { setAttachOpen(false); setTimeout(() => setLocMode("choose"), 60); }} icon={<PinIcon className="h-5 w-5" />} />
              </div>
            </div>
          </>
        )}
        <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ""; }} />
        <input ref={galRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ""; }} />
      </div>

      {/* Location: every way to say where */}
      {locMode && <LocationSheet mode={locMode} onClose={() => setLocMode(null)} onSend={sendPin} />}
    </div>
  );
}

/* One message. The citizen's in a soft grey rounded bubble on the right; the bot's as clean text on the left. */
function Turn({ m, onFix, onAfter }: { m: Msg; onFix: (id: string, fixed: boolean) => void; onAfter: (id: string, f?: File) => void }) {
  const mine = m.from === "me";
  const row = `anim-rise flex ${mine ? "justify-end" : "justify-start gap-3"}`;
  const bubble = "max-w-[80%] rounded-[24px] bg-[#f4f4f4] px-5 py-2.5 text-[16px] leading-[1.55] text-[#0d0d0d]";
  const avatar = <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#e5e5e5] text-[13px] font-semibold">न</span>;
  const said = "min-w-0 max-w-[88%] whitespace-pre-line pt-1 text-[16px] leading-[1.65] text-[#0d0d0d]";

  if (m.type === "typing")
    return <div className={row}>{avatar}<div className="flex items-center gap-2 pt-2 text-[15px] text-[#5d5d5d]"><span className="h-3 w-3 animate-pulse rounded-full bg-[#12372A]" /> {m.label ?? "Checking your complaint…"}</div></div>;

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

  if (m.type === "escalate")
    return (
      <div className={row}>
        {avatar}
        <div className="w-[min(88%,420px)] rounded-[24px] border border-[#f3c9bd] bg-[#fff6f3] p-5">
          <div className="text-[17px] font-semibold">⏰ {m.publicId} missed its deadline</div>
          <p className="mt-1.5 text-[15px] leading-relaxed text-[#3d3d3d]">It&apos;s still not fixed. Take it one step up{m.escalation ? <> to <b className="font-semibold">{m.escalation}</b></> : ""}: the message is ready, with the photo link, map pin and the fix-photo link.</p>
          <a href={m.url} target="_blank" rel="noopener noreferrer"
            className="mt-4 flex h-11 items-center justify-center gap-2 rounded-full bg-[#25d366] text-[15px] font-medium text-[#0b3d1f] transition hover:bg-[#1fbe5b]">
            <WhatsAppIcon className="h-[18px] w-[18px]" /> Escalate on WhatsApp
          </a>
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
                <button onClick={() => onFix(m.publicId, true)} className="h-11 rounded-full bg-[#12372A] text-[15px] font-medium text-white transition hover:bg-[#1E4D3B] active:scale-[0.98]">Yes, fixed</button>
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
    const when = (iso?: string | null) => iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : null;
    const due = when(o.slaDueAt);
    if (o.kind !== "created")
      return <div className={row}>{avatar}<div className={said}>{md(o.reply)}{o.kind === "duplicate" && <MapLink id={o.publicId} />}</div></div>;
    return (
      <div className={row}>
        {avatar}
        <div className="min-w-0 flex-1">
          <p className="pt-1 text-[16px] leading-[1.65]">{o.test ? "Test complaint saved (Hyderabad test area, not sent to any authority)." : <>Your complaint is filed and routed to <b className="font-semibold">{o.authority ?? "the municipal body"}</b>. Here&apos;s your ticket.</>}</p>
          <div className="mt-3 w-full max-w-[460px] overflow-hidden rounded-[24px] border border-[#e5e5e5] bg-white">
            <div className="flex items-start justify-between gap-3 p-5">
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-[#5d5d5d]">Complaint</div>
                <div className="text-[30px] font-semibold leading-tight tracking-[-0.01em] tabular-nums">{o.publicId}</div>
              </div>
              {o.urgent
                ? <span className="mt-1 shrink-0 rounded-full bg-[#d92d20] px-3 py-1 text-[13px] font-semibold text-white">🚨 URGENT</span>
                : <span className="mt-1 shrink-0 rounded-full bg-[#e7f6f0] px-3 py-1 text-[13px] font-medium text-[#0b7a5c]">Open</span>}
            </div>
            <div className="px-5">
              <div className="text-[17px] font-semibold">{info?.label ?? o.category} <span className="font-normal text-[#5d5d5d]">· {info?.hi}</span></div>
              <p className="mt-1 text-[15px] leading-relaxed text-[#3d3d3d]">{o.summary ?? o.reply.split("\n")[1] ?? ""}</p>
            </div>
            <dl className="m-3 mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-[18px] bg-[#f7f7f7] p-4 text-[14px]">
              <Fact wide k="Routed to" v={o.test ? "Nobody (test area). In Indore: IMC" : o.authority ?? "—"} />
              <Fact k="Department" v={o.department ?? "—"} />
              <Fact k={o.wardNo ? "Ward" : "Area"} v={o.wardNo ? `${o.wardNo} · ${o.wardName}` : o.wardName ?? "—"} />
              <Fact wide k="Where" v={o.address ?? "Your pin"} />
              <Fact k="Filed on" v={when(o.filedAt) ?? "—"} />
              <Fact k="Fix by" v={due ? `${due}${o.urgent ? " (our 4-hour urgent target)" : o.officialTarget ? " (IMC's 24-hour target)" : " (our 7-day target)"}` : "—"} />
              {o.escalation && <Fact wide k={o.urgent ? "Also tell now (urgent)" : "If not fixed in time"} v={o.escalation} />}
            </dl>
            {o.urgent && (
              <div className="mx-3 mb-3 rounded-[18px] bg-[#fff6f3] p-4">
                <p className="text-[14.5px] font-semibold text-[#b42318]">Danger to people? Call now, don&apos;t wait</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <a href="tel:112" className="flex h-11 items-center justify-center rounded-full bg-[#d92d20] text-[15px] font-semibold text-white">Call 112</a>
                  {o.channels?.filter((c) => c.kind === "phone").slice(0, 1).map((c) => (
                    <a key={c.label} href={`tel:${c.value}`} className="flex h-11 items-center justify-center rounded-full border border-[#f3c9bd] bg-white px-2 text-center text-[13.5px] font-semibold leading-tight">{c.label}</a>
                  ))}
                </div>
              </div>
            )}
            {o.handoffUrl && (
              <div className="mx-3 mb-3 rounded-[18px] border border-[#e5e5e5] p-4">
                <p className="text-[14.5px] font-semibold">Send it to them from your WhatsApp</p>
                <p className="mt-1 text-[13.5px] leading-snug text-[#5d5d5d]">The message is ready: problem, photo, map pin, deadline and a link where they upload the fix photo. Send it to your ward member, councillor, sarpanch or the office.</p>
                <a href={o.handoffUrl} target="_blank" rel="noopener noreferrer"
                  className="mt-3 flex h-11 items-center justify-center gap-2 rounded-full bg-[#25d366] text-[15px] font-medium text-[#0b3d1f] transition hover:bg-[#1fbe5b]">
                  <WhatsAppIcon className="h-[18px] w-[18px]" /> Send on WhatsApp
                </a>
                {!!o.channels?.length && (
                  <ul className="mt-3 grid gap-1.5 text-[13.5px]">
                    {o.channels.filter((c) => c.kind !== "whatsapp").map((c) => (
                      <li key={c.label} className="flex justify-between gap-3">
                        <span className="text-[#5d5d5d]">{c.label}</span>
                        <a className="shrink-0 font-medium underline underline-offset-2" target="_blank" rel="noopener noreferrer"
                          href={c.kind === "phone" ? `tel:${c.value}` : c.value}>{c.kind === "phone" ? c.value : "Open"}</a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            {o.description && o.description !== o.summary && (
              <p className="mx-5 -mt-1 mb-3 text-[13.5px] leading-snug text-[#5d5d5d]"><span className="font-medium text-[#3d3d3d]">What the AI saw:</span> {o.description}</p>
            )}
            {!o.test && o.publicId && (
              <label className="mx-3 mb-2 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-[#e5e5e5] text-[15px] font-medium transition hover:bg-[#f4f4f4]">
                <CamIcon className="h-[18px] w-[18px]" /> Fixed? Send an after photo
                <input type="file" accept="image/*" className="hidden" onChange={(e) => { onAfter(o.publicId!, e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            )}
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
function Fact({ k, v, wide }: { k: string; v: string; wide?: boolean }) {
  return <div className={`min-w-0 ${wide ? "col-span-2" : ""}`}><dt className="text-[12.5px] text-[#5d5d5d]">{k}</dt><dd className="font-medium leading-snug">{v}</dd></div>;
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
