"use client";
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Registers the service worker (needed for "Share → Nagrik AI" from the gallery on Android) and offers to install the app:
// - Android / desktop Chrome / Edge: a real "Install app" button (the browser's own install prompt).
// - iPhone / iPad (Safari has no install prompt): the same button shows the 2 taps to add it to the home screen.
// Hidden once the app is already installed and opened from the home screen.
export default function AppInstall({ className = "", label = "Install app" }: { className?: string; label?: string }) {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const h = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); };
    const done = () => { setEvt(null); setInstalled(true); };
    window.addEventListener("beforeinstallprompt", h);
    window.addEventListener("appinstalled", done);
    const framed = window.self !== window.top; // inside the phone frame (/app): already the app
    const t = setTimeout(() => { setInstalled(standalone || framed); setIos(isIos && !standalone && !framed); }, 0);
    return () => { clearTimeout(t); window.removeEventListener("beforeinstallprompt", h); window.removeEventListener("appinstalled", done); };
  }, []);

  if (installed || (!evt && !ios)) return null;
  return (
    <span className="relative inline-flex">
      <button
        onClick={async () => {
          if (evt) { await evt.prompt(); await evt.userChoice.catch(() => null); setEvt(null); return; }
          setHint((x) => !x);
        }}
        className={className}
        title="Install Nagrik AI on your phone: it opens like an app, and on Android you can share photos to it from your gallery"
      >
        {label}
      </button>
      {hint && (
        <span role="status" className="absolute left-1/2 top-full z-50 mt-2 w-[260px] -translate-x-1/2 border-2 border-[#12372A] bg-white p-3 text-left text-[14px] leading-snug text-[#12372A] shadow-[4px_4px_0_#12372A]">
          On iPhone: tap <b>Share</b> <span aria-hidden>(the square with ↑)</span> at the bottom of Safari, then <b>Add to Home Screen</b>.
        </span>
      )}
    </span>
  );
}
