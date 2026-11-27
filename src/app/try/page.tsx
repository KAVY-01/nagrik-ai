import type { Metadata, Viewport } from "next";
import Link from "next/link";
import TryChatLoader from "@/components/TryChatLoader";

export const metadata: Metadata = {
  title: "Try Nagrik AI · Indore",
  description: "Chat with the Nagrik AI bot: send a photo, voice note or message about a civic problem in Indore and see where it goes.",
};
export const viewport: Viewport = { themeColor: "#1f3d2b", viewportFit: "cover" };

const STEPS = [
  ["01", "Send it like a text", "A photo, a voice note in Hindi or Hinglish, or a message. No app, no form, no login."],
  ["02", "AI reads it, code routes it", "Sorted into 12 categories, then sent to the right IMC department and ward. The AI never decides the location."],
  ["03", "Fixes get proven", "An officer's “after” photo has to match the spot, the time and the problem before a complaint can close."],
];

export default function TryPage() {
  return (
    <main className="app-screen h-dvh bg-sand-light text-ink lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-20 lg:px-[max(5vw,40px)]">
      <section className="hidden max-w-xl lg:block">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-forest/80 transition hover:text-forest">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-forest font-serif text-sand">न</span>Nagrik AI · Indore
        </Link>
        <h1 className="mt-8 text-[56px] font-semibold leading-[0.98] tracking-[-0.035em] text-forest xl:text-[68px]">
          Report a civic problem the way you <span className="font-serif font-normal italic text-marigold-deep">text a friend.</span>
        </h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
          This is the same bot that runs on WhatsApp. Try it here: send something, drop a pin in Indore, and watch it land with the right department.
        </p>
        <ol className="mt-12 space-y-7 border-l border-forest/15 pl-6">
          {STEPS.map(([n, title, body]) => (
            <li key={n} className="relative">
              <span className="absolute -left-[31px] top-1 h-2.5 w-2.5 rounded-full bg-forest ring-4 ring-sand-light" />
              <div className="flex items-center gap-2 font-mono text-[11px] tracking-widest text-marigold-deep">{n}{n === "03" && <span className="rounded-full bg-marigold/15 px-2 py-0.5 font-sans text-[10px] font-semibold tracking-normal">Coming next</span>}</div>
              <div className="mt-0.5 text-[17px] font-semibold text-forest">{title}</div>
              <div className="mt-1 text-[15px] leading-relaxed text-muted">{body}</div>
            </li>
          ))}
        </ol>
        <Link href="/map" className="group mt-12 inline-flex h-12 items-center gap-2 rounded-full bg-forest px-6 text-[15px] font-medium text-sand-light transition hover:bg-forest-soft">
          Open the live map <span className="transition group-hover:translate-x-0.5">→</span>
        </Link>
      </section>

      <div className="h-dvh lg:h-[min(840px,calc(100dvh-64px))] lg:w-[410px] lg:overflow-hidden lg:rounded-[44px] lg:bg-forest-deep lg:p-2.5 lg:shadow-[0_40px_90px_-30px_rgba(20,40,28,0.6)]">
        <div className="h-full overflow-hidden lg:rounded-[36px]">
          <TryChatLoader />
        </div>
      </div>
    </main>
  );
}
