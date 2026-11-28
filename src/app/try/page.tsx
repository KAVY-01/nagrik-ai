import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Image from "next/image";
import TryChatLoader from "@/components/TryChatLoader";
import rajwada from "../../../public/img/rajwada-indore-2.jpg";

export const metadata: Metadata = {
  title: "Try the bot · Nagrik AI",
  description: "Chat with the Nagrik AI bot: send a photo, voice note or message about a civic problem in Indore and see where it goes.",
};
export const viewport: Viewport = { themeColor: "#111111", viewportFit: "cover" };

const STEPS = [
  ["Send it like a text", "A photo, a voice note in Hindi or Hinglish, or a message."],
  ["Drop a pin in Indore", "Tap the map, use your location, or pick Rajwada or Palasia."],
  ["Watch it land", "You get a ticket with the ward, the department and a target time."],
];

export default function TryPage() {
  return (
    <main className="app-screen h-dvh bg-sand p-0 text-ink md:grid md:place-items-center md:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(380px,440px)] lg:gap-0 lg:p-0">
      {/* Laptop: the story, on black */}
      <section className="hidden h-full min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] bg-ink text-ivory lg:grid">
        <nav className="flex items-center justify-between px-10 pb-4 pt-7">
          <Link href="/" className="font-display text-[30px] uppercase leading-none hover:opacity-80">Nagrik AI</Link>
          <div className="flex items-center gap-8 text-[16px] font-semibold">
            <Link href="/" className="underline-offset-4 hover:underline">Home</Link>
            <Link href="/map" className="underline-offset-4 hover:underline">Live map</Link>
          </div>
        </nav>
        <div className="grid min-h-0 grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-end gap-10 px-10">
          <div className="pb-2">
            <h1 className="font-display text-[clamp(84px,9vw,150px)] uppercase leading-[0.86]">Try the bot</h1>
            <p className="mt-6 max-w-[34ch] text-[19px] leading-[1.5] text-ivory/85">
              The same bot that runs on WhatsApp. Send a photo, a voice note or a message, drop a pin in Indore, and watch it reach the right department.
            </p>
          </div>
          <div className="relative h-full min-h-0 overflow-hidden">
            <Image src={rajwada} alt="The carved facade of Rajwada palace in Indore" fill priority sizes="30vw" className="drift object-cover object-[50%_35%] grayscale" />
          </div>
        </div>
        <ol className="grid grid-cols-3 gap-px bg-forest-soft px-0 pt-px">
          {STEPS.map(([t, b]) => (
            <li key={t} className="bg-ink px-10 py-7">
              <div className="text-[19px] font-semibold leading-tight">{t}</div>
              <p className="mt-2 text-[16px] leading-snug text-ivory/75">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* The chat: full screen on phones, a centred panel on tablets, a full-height column on laptops */}
      <div className="h-dvh w-full md:h-[min(900px,calc(100dvh-48px))] md:max-w-[560px] md:overflow-hidden lg:h-dvh lg:max-w-none">
        <div className="h-full overflow-hidden">
          <TryChatLoader />
        </div>
      </div>
    </main>
  );
}
