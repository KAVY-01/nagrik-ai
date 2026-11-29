"use client";
import dynamic from "next/dynamic";

// Client-only: the chat restores itself from sessionStorage and stamps local times.
const TryChat = dynamic(() => import("./TryChat"), {
 ssr: false,
 // Shown instantly while the chat code loads: the same first screen, so the page is never blank.
 loading: () => (
  <div className="gpt flex h-full flex-col bg-white text-[#12372A]">
   <div className="px-4 pb-2 pt-3"><div className="font-pixel text-[19px] font-bold">Report a civic problem</div><div className="text-[13px] text-[#55625A]">Nagrik AI · Indore · replies in seconds</div></div>
   <div className="flex flex-1 flex-col items-center justify-center px-4 pb-10 text-center">
    <h1 className="font-pixel text-[clamp(30px,4.6vw,42px)] font-bold">What&apos;s the problem?</h1>
    <p className="mt-2 text-[16px] text-[#55625A]">Send a photo, a voice note or a message. Then share where it is.</p>
    <div className="mt-8 h-[58px] w-full max-w-[720px] border-2 border-[#12372A]" />
   </div>
  </div>
 ),
});

export default function TryChatLoader() {
 return <TryChat />;
}
