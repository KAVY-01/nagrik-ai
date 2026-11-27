"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { shrinkImage, startWavRecording, type WavRecorder } from "@/lib/wav";

const PinPicker = dynamic(() => import("./PinPicker"), {
  ssr: false,
  loading: () => <div className="grid h-64 place-items-center rounded-xl bg-neutral-100 text-sm text-neutral-500 sm:h-72">Loading map…</div>,
});

type Outcome = { kind: string; reply: string; publicId?: string; category?: string; department?: string | null; wardNo?: number | null; wardName?: string | null; status?: string; error?: string };
const MAX_REC = 60;
const SAMPLE_SPOTS = [
  { name: "Rajwada", lat: 22.7186, lng: 75.8551 },
  { name: "Vijay Nagar", lat: 22.7533, lng: 75.8937 },
  { name: "Palasia", lat: 22.7244, lng: 75.8869 },
];

export default function TryForm() {
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [voice, setVoice] = useState<{ blob: Blob; url: string } | null>(null);
  const [text, setText] = useState("");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [rec, setRec] = useState<WavRecorder | null>(null);
  const [recSecs, setRecSecs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<Outcome | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  useEffect(() => () => { if (voice) URL.revokeObjectURL(voice.url); }, [voice]);

  const onPhoto = async (f?: File) => {
    if (!f) return;
    const blob = await shrinkImage(f);
    setPhoto({ blob, url: URL.createObjectURL(blob) });
  };

  const recRef = useRef<WavRecorder | null>(null);
  const stopRec = async () => {
    const r = recRef.current;
    if (!r) return;
    recRef.current = null;
    const blob = await r.stop();
    setRec(null);
    setVoice({ blob, url: URL.createObjectURL(blob) });
  };
  const toggleRec = async () => {
    setErr(null);
    if (recRef.current) return stopRec();
    try {
      setRecSecs(0);
      const r = await startWavRecording(MAX_REC, (s) => {
        setRecSecs(s);
        if (s >= MAX_REC) void stopRec(); // auto-stop at the limit
      });
      recRef.current = r;
      setRec(r);
    } catch {
      setErr("Microphone blocked. Allow mic access in your browser, or type the problem instead.");
    }
  };

  const useMyLocation = () => {
    setErr(null);
    navigator.geolocation?.getCurrentPosition(
      (p) => setPin({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setErr("Couldn't get your location. Tap the map instead."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const canSend = !busy && !rec && (photo || voice || text.trim()) && pin;

  const submit = async () => {
    if (!canSend) return;
    setBusy(true); setErr(null); setOut(null);
    try {
      const fd = new FormData();
      if (photo) fd.append("image", photo.blob, "photo.jpg");
      if (voice) fd.append("audio", voice.blob, "voice.wav");
      if (text.trim()) fd.append("text", text.trim());
      fd.append("lat", String(pin!.lat));
      fd.append("lng", String(pin!.lng));
      const res = await fetch("/api/complaints", { method: "POST", body: fd });
      const data: Outcome = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || `Error ${res.status}`);
      setOut(data);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      setErr(e instanceof Error && /models failed/.test(e.message)
        ? "The AI is busy right now. Please try again in a few seconds."
        : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const reset = () => { setPhoto(null); setVoice(null); setText(""); setOut(null); setErr(null); };

  return (
    <div className="space-y-5">
      {/* 1. What's the problem */}
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 sm:p-5">
        <h2 className="text-base font-semibold">1. Show the problem <span className="font-normal text-neutral-500">· समस्या दिखाएँ</span></h2>
        <p className="mt-0.5 text-sm text-neutral-500">Any one is enough: a photo, a voice note (Hindi, Hinglish or English) or text.</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button onClick={() => fileRef.current?.click()}
            className="flex min-h-28 flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 p-3 text-sm text-neutral-600 active:bg-neutral-100">
            {photo
              ? /* eslint-disable-next-line @next/next/no-img-element -- local blob preview */ <img src={photo.url} alt="Your photo" className="max-h-40 rounded-lg object-contain" />
              : <><span className="text-2xl">📷</span><span className="font-medium">Add photo</span><span className="text-xs text-neutral-500">Camera or gallery</span></>}
          </button>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />

          <div className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 p-3 text-sm text-neutral-600">
            {voice && !rec ? (
              <>
                <audio src={voice.url} controls className="w-full" />
                <button onClick={() => setVoice(null)} className="text-xs text-neutral-500 underline">Remove voice note</button>
              </>
            ) : (
              <>
                <button onClick={toggleRec}
                  className={`grid h-14 w-14 place-items-center rounded-full text-2xl text-white shadow active:scale-95 ${rec ? "animate-pulse bg-red-600" : "bg-emerald-600"}`}
                  aria-label={rec ? "Stop recording" : "Record voice note"}>
                  {rec ? "■" : "🎤"}
                </button>
                <span className="font-medium">{rec ? `Recording… ${Math.floor(recSecs)}s / ${MAX_REC}s (tap to stop)` : "Record voice note"}</span>
              </>
            )}
          </div>
        </div>

        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2}
          placeholder="Or type: e.g. “Gali mein 3 din se kachra pada hai”"
          className="mt-3 w-full resize-none rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-[15px] text-neutral-900 placeholder:text-neutral-400" />
      </section>

      {/* 2. Where */}
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">2. Where is it? <span className="font-normal text-neutral-500">· कहाँ है?</span></h2>
            <p className="mt-0.5 text-sm text-neutral-500">Tap the map in Indore. Outside Indore, it will be politely rejected.</p>
          </div>
          <button onClick={useMyLocation} className="h-9 rounded-full border border-neutral-300 px-3 text-sm font-medium active:bg-neutral-50">📍 Use my location</button>
        </div>
        <div className="mt-3"><PinPicker value={pin} onChange={setPin} /></div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-neutral-500">Not in Indore? Try a spot:</span>
          {SAMPLE_SPOTS.map((s) => (
            <button key={s.name} onClick={() => setPin({ lat: s.lat, lng: s.lng })} className="rounded-full bg-neutral-100 px-2.5 py-1 font-medium active:bg-neutral-200">{s.name}</button>
          ))}
          {pin && <span className="ml-auto tabular-nums text-neutral-500">{pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}</span>}
        </div>
      </section>

      {/* Send */}
      <button onClick={submit} disabled={!canSend}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald-600 text-base font-semibold text-white shadow-sm transition disabled:bg-neutral-300 active:bg-emerald-700">
        {busy ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> AI is checking your complaint…</> : "Send complaint"}
      </button>
      {!canSend && !busy && !out && (
        <p className="-mt-3 text-center text-xs text-neutral-500">
          {!(photo || voice || text.trim()) ? "Add a photo, voice note or text." : !pin ? "Tap the map to set the location." : rec ? "Stop the recording first." : ""}
        </p>
      )}
      {err && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}

      {/* Result: shown like the WhatsApp reply */}
      {out && (
        <section ref={resultRef} className="space-y-3 rounded-2xl bg-[#efeae2] p-4 ring-1 ring-black/5 sm:p-5">
          <div className="text-xs font-medium uppercase tracking-wide text-neutral-500">What the citizen gets on WhatsApp</div>
          <div className="max-w-[90%] whitespace-pre-line rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-[15px] leading-snug shadow-sm">{out.reply}</div>
          {out.kind === "created" && (
            <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              <Fact k="Ticket" v={out.publicId} />
              <Fact k="Category" v={out.category?.replaceAll("_", " ")} />
              <Fact k="Ward" v={out.wardNo ? `${out.wardNo} · ${out.wardName}` : "—"} />
              <Fact k="Department" v={out.department ?? "—"} />
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            {(out.kind === "created" || out.kind === "duplicate") && (
              <a href="/map" className="h-10 rounded-full bg-neutral-900 px-4 text-sm font-medium leading-10 text-white">See it on the live map →</a>
            )}
            <button onClick={reset} className="h-10 rounded-full border border-neutral-400 px-4 text-sm font-medium">Try another</button>
          </div>
        </section>
      )}
    </div>
  );
}

function Fact({ k, v }: { k: string; v?: string | null }) {
  return (
    <div className="rounded-xl bg-white/80 px-3 py-2">
      <div className="text-[11px] text-neutral-500">{k}</div>
      <div className="truncate font-medium capitalize">{v ?? "—"}</div>
    </div>
  );
}
