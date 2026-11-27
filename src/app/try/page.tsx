import type { Metadata, Viewport } from "next";
import TryChat from "@/components/TryChat";

export const metadata: Metadata = {
  title: "Try Nagrik AI · Indore",
  description: "Chat with the Nagrik AI bot: send a photo, voice note or message about a civic problem in Indore and see where it goes.",
};
export const viewport: Viewport = { themeColor: "#0b3d2e", viewportFit: "cover" };

const STEPS = [
  ["📸", "Send a photo, voice note or message", "Hindi, Hinglish or English. No app, no form, no login."],
  ["🧭", "AI sorts it, code routes it", "12 categories → the right IMC department, ward and target time. The AI never picks the location."],
  ["✅", "Fixes get checked", "Officers upload an \"after\" photo; GPS, time and AI must agree before a complaint closes."],
];

export default function TryPage() {
  return (
    <main className="h-dvh bg-[#f4f1ea] text-neutral-900 lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-16 lg:px-[max(4vw,32px)]">
      {/* Story column (desktop) */}
      <section className="hidden max-w-xl lg:block">
        <p className="text-sm font-medium tracking-wide text-emerald-800">NAGRIK AI · INDORE</p>
        <h1 className="mt-3 text-5xl font-semibold leading-[1.05] tracking-tight xl:text-6xl">
          Report a civic problem the way you text a friend.
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-neutral-600">
          This is the same bot that runs on WhatsApp. Try it here: send something, share a spot in Indore, and watch it land with the right department.
        </p>
        <ol className="mt-10 space-y-6">
          {STEPS.map(([icon, title, body]) => (
            <li key={title} className="flex gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-xl shadow-sm ring-1 ring-black/5">{icon}</span>
              <div>
                <div className="font-semibold">{title}</div>
                <div className="text-[15px] leading-relaxed text-neutral-600">{body}</div>
              </div>
            </li>
          ))}
        </ol>
        <a href="/map" className="mt-10 inline-flex h-11 items-center rounded-full bg-neutral-900 px-5 text-sm font-medium text-white">Open the live map →</a>
      </section>

      {/* Chat: full screen on phones, a phone-sized panel on desktop */}
      <div className="h-dvh lg:h-[min(820px,calc(100dvh-64px))] lg:w-[400px] lg:overflow-hidden lg:rounded-[2.25rem] lg:shadow-[0_30px_80px_-20px_rgba(11,61,46,0.45)] lg:ring-8 lg:ring-neutral-900">
        <TryChat />
      </div>
    </main>
  );
}
