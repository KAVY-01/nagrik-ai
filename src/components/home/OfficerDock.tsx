"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PixelIcon, Bit } from "@/components/Pixel";

// A small window docked in the bottom-right corner (laptops): the shortcut for judges to play the officer
// and try to fake a fix. Can be closed; stays closed for this visit.
export default function OfficerDock() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let closed = false;
    try { closed = sessionStorage.getItem("officer-dock-closed") === "1"; } catch {}
    const t = setTimeout(() => setOpen(!closed), 1200); // appear after the first look at the page
    return () => clearTimeout(t);
  }, []);
  if (!open) return null;
  return (
    <aside aria-label="Officer view shortcut" className="anim-fade fixed bottom-5 right-5 z-40 hidden w-[300px] lg:block">
      <div className="win">
        <div className="win-bar">
          <span className="win-box" aria-hidden />
          <span className="win-title">officer_view.exe</span>
          <span className="flex-1" />
          <button onClick={() => { setOpen(false); try { sessionStorage.setItem("officer-dock-closed", "1"); } catch {} }}
            aria-label="Close" className="grid h-5 w-5 place-items-center border-2 border-[#12372A] bg-white text-[12px] leading-none">×</button>
        </div>
        <div className="p-4">
          <Bit className="block text-[#2E5A45]">FOR JUDGES</Bit>
          <p className="font-pixel mt-1 text-[20px] font-bold leading-tight">Play the officer. Try to fake a fix.</p>
          <p className="mt-1.5 text-[14px] leading-snug">Open a complaint, upload any photo as &ldquo;fixed&rdquo;, and watch the 5 checks catch it.</p>
          <Link href="/officer" className="px-btn mt-3 h-10 w-full bg-[#8BCB4A] text-[15px]"><PixelIcon name="arrow" size={14} />Open officer view</Link>
          <Bit className="mt-2 block text-center text-[#55625A]">Passcode 1234 · one tap on the next page</Bit>
        </div>
      </div>
    </aside>
  );
}
