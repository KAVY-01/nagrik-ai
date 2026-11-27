import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Image from "next/image";
import TryChatLoader from "@/components/TryChatLoader";
import rajwada from "../../../public/img/rajwada-indore-2.jpg";

export const metadata: Metadata = {
  title: "Try the bot · Nagrik AI",
  description: "Chat with the Nagrik AI bot: send a photo, voice note or message about a civic problem in Indore and see where it goes.",
};
export const viewport: Viewport = { themeColor: "#1f3d2b", viewportFit: "cover" };

const STEPS = [
  ["Send it like a text", "A photo, a voice note in Hindi or Hinglish, or a message."],
  ["Drop a pin in Indore", "Tap the map, use your location, or pick Rajwada or Palasia."],
  ["Watch it land", "You get a ticket with the ward, the department and a target time."],
];

export default function TryPage() {
  return (
    <main className="app-screen h-dvh bg-sand-light p-0 text-ink md:grid md:place-items-center md:p-4 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-2 lg:p-2.5">
      {/* Laptop: the story column, as tiles */}
      <section className="hidden h-full min-h-0 grid-rows-[60px_minmax(0,1fr)_auto] gap-2 lg:grid">
        <div className="grid grid-cols-[60px_1fr] gap-2">
          <Link href="/" aria-label="Nagrik AI home" className="press grid place-items-center bg-forest font-display text-[26px] text-sand">न</Link>
          <div className="flex items-center gap-7 bg-sand px-6 text-[17px] font-semibold text-forest-deep">
            <Link href="/" className="hover:underline underline-offset-4">Home</Link>
            <Link href="/map" className="hover:underline underline-offset-4">Live map</Link>
          </div>
        </div>
        <div className="grid min-h-0 grid-cols-2 gap-2">
          <div className="flex flex-col justify-end bg-ivory p-6">
            <h1 className="font-display text-[clamp(52px,5.4vw,88px)] leading-[0.9] tracking-[-0.045em] text-forest">Try the bot</h1>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-ink">
              This is the same bot that runs on WhatsApp. Send something, drop a pin in Indore and watch it reach the right department.
            </p>
          </div>
          <div className="relative overflow-hidden">
            <Image src={rajwada} alt="The carved facade of Rajwada palace in Indore" fill priority sizes="30vw" className="object-cover object-[50%_35%] grayscale" />
          </div>
        </div>
        <ol className="grid grid-cols-3 gap-2">
          {STEPS.map(([t, b], i) => (
            <li key={t} className={`${i === 2 ? "bg-marigold" : i === 1 ? "bg-sand" : "bg-ivory"} p-5`}>
              <div className="text-[20px] font-semibold leading-tight text-forest-deep">{t}</div>
              <p className="mt-2 text-[17px] leading-snug text-forest-deep">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* The chat: full screen on phones, a centred panel on tablets, a tall column on laptops */}
      <div className="h-dvh w-full md:h-[min(900px,calc(100dvh-32px))] md:max-w-[560px] md:overflow-hidden md:bg-forest-deep md:p-2 lg:h-[calc(100dvh-20px)] lg:max-w-none">
        <div className="h-full overflow-hidden">
          <TryChatLoader />
        </div>
      </div>
    </main>
  );
}
