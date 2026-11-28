"use client";
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Registers the service worker (needed for "Share → Nagrik AI" from the gallery on Android)
// and shows an Install button only when the browser offers installation.
export default function AppInstall({ className = "" }: { className?: string }) {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const h = (e: Event) => { e.preventDefault(); setEvt(e as InstallEvent); };
    const done = () => setEvt(null);
    window.addEventListener("beforeinstallprompt", h);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("beforeinstallprompt", h); window.removeEventListener("appinstalled", done); };
  }, []);
  if (!evt) return null;
  return (
    <button
      onClick={async () => { await evt.prompt(); await evt.userChoice.catch(() => null); setEvt(null); }}
      className={className}
      title="Install Nagrik AI: then share photos to it straight from your gallery"
    >
      Install app
    </button>
  );
}
