"use client";
import { useEffect, useState } from "react";

// The installed app always looks like a phone app.
// On a phone it simply opens the report chat full screen.
// On a tablet or laptop it shows the same app inside a phone-sized frame (an iframe is a real phone-width
// screen, so every page uses its true mobile layout), and asks the app window to shrink to phone size.
const PHONE_W = 400, PHONE_H = 860;

export default function AppFrame() {
  const [mode, setMode] = useState<"wait" | "frame">("wait");
  const [src, setSrc] = useState("/try");

  useEffect(() => {
    const p = new URLSearchParams(location.search).get("open");
    const start = p && p.startsWith("/") && !p.startsWith("//") ? p : "/try";
    if (window.innerWidth < 600) { location.replace(start); return; } // a phone: no frame needed
    const t = setTimeout(() => { setSrc(start); setMode("frame"); }, 0);
    // Installed app on a laptop: make the window phone-shaped (browsers ignore this for normal tabs).
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    if (standalone) { try { window.resizeTo(PHONE_W + 80, Math.min(screen.availHeight, PHONE_H + 110)); } catch {} }
    return () => clearTimeout(t);
  }, []);

  if (mode === "wait") return <main className="h-dvh bg-[#F4F6F1]" />;
  return (
    <main className="relative grid h-dvh place-items-center overflow-hidden bg-[#F4F6F1] p-3">
      <div className="dither dither-fade pointer-events-none absolute inset-x-0 top-0 h-[60%]" aria-hidden />
      <div className="relative flex h-full max-h-[880px] w-full max-w-[400px] flex-col border-2 border-[#12372A] bg-white shadow-[6px_6px_0_#12372A]">
        <iframe
          src={src}
          title="Nagrik AI app"
          allow="geolocation; microphone; camera; clipboard-write; web-share"
          className="h-full w-full flex-1 border-0"
        />
      </div>
    </main>
  );
}
