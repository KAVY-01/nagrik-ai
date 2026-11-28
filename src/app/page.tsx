import Link from "next/link";
import LiveBoard from "@/components/home/LiveBoard";
import Reveal from "@/components/home/Reveal";

const STEPS = [
  {
    title: "Send it",
    text: "Send a photo, a voice note in Hindi or Hinglish, or a message on WhatsApp, then share the location.",
    icon: <path d="M4 8h3l2-3h6l2 3h3v11H4z M12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" />,
  },
  {
    title: "We send it to the right office",
    text: "AI works out what the problem is. Code finds your ward and the right IMC department, with IMC's 24-hour target.",
    icon: <path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21Z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
  },
  {
    title: "We check the fix",
    text: "When the department says it's fixed, their photo is checked, and you get the final say: fixed or not.",
    icon: <path d="M20 6 9 17l-5-5" />,
  },
];

const CHECKS = [
  ["Same place", "The officer's photo must be taken within 50 metres of your complaint."],
  ["Taken after", "The photo must be newer than your complaint, so old photos don't count."],
  ["Problem gone", "AI compares your photo with theirs. Reused or unchanged photos get flagged."],
  ["Your answer", "You get a message: is it really fixed? Say no, and it reopens."],
];

const pill = "inline-flex h-12 items-center justify-center rounded-full px-6 text-[15px] font-medium transition active:scale-[0.98]";

export default function Home() {
  return (
    <main className="min-h-dvh bg-white text-[#0d0d0d]">
      <Reveal />

      {/* Navigation */}
      <nav className="sticky top-0 z-20 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center justify-between gap-4 px-4 md:px-6">
          <Link href="/" className="flex items-center gap-2 text-[17px] font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#0d0d0d] text-[14px] text-white">न</span>
            Nagrik AI
          </Link>
          <div className="flex items-center gap-1 md:gap-2">
            <a href="#how" className="hidden rounded-full px-4 py-2 text-[15px] text-[#3d3d3d] transition hover:bg-[#f4f4f4] md:inline-flex">How it works</a>
            <Link href="/map" className="rounded-full px-4 py-2 text-[15px] text-[#3d3d3d] transition hover:bg-[#f4f4f4]">Live map</Link>
            <Link href="/try" className="rounded-full bg-[#0d0d0d] px-4 py-2 text-[15px] font-medium text-white transition hover:bg-[#2f2f2f]">Try it</Link>
          </div>
        </div>
      </nav>

      {/* Hero: what it is, in one look */}
      <section className="mx-auto max-w-[820px] px-4 pb-16 pt-16 text-center md:pt-24">
        <h1 className="text-[clamp(36px,6vw,64px)] font-semibold leading-[1.05] tracking-[-0.03em]">
          Report a civic problem in Indore, right from WhatsApp
        </h1>
        <p className="mx-auto mt-5 max-w-[560px] text-[clamp(17px,2vw,20px)] leading-relaxed text-[#5d5d5d]">
          Send a photo or a voice note. It goes to the right city department, and it only closes when it&apos;s really fixed.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/try" className={`${pill} bg-[#0d0d0d] text-white hover:bg-[#2f2f2f]`}>Try it now</Link>
          <Link href="/map" className={`${pill} border border-[#e5e5e5] hover:bg-[#f4f4f4]`}>See the live map</Link>
        </div>
        <p className="mt-6 text-[14px] text-[#8f8f8f]">Free · Hindi, Hinglish or English · No app, no login</p>
      </section>

      {/* Live complaints */}
      <section id="board" className="mx-auto max-w-[1100px] scroll-mt-20 px-4 pb-24 md:px-6">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[24px] font-semibold tracking-[-0.02em]">Happening now in Indore</h2>
            <p className="mt-1 text-[15px] text-[#5d5d5d]">Real complaints, updated live. Tap one to see details.</p>
          </div>
          <Link href="/map" className="hidden shrink-0 rounded-full border border-[#e5e5e5] px-4 py-2 text-[14px] font-medium transition hover:bg-[#f4f4f4] sm:inline-flex">View all on the map</Link>
        </div>
        <div data-reveal><LiveBoard /></div>
        <Link href="/map" className="mt-4 flex h-12 items-center justify-center rounded-full border border-[#e5e5e5] text-[15px] font-medium transition hover:bg-[#f4f4f4] sm:hidden">View all on the map</Link>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 bg-[#f9f9f9] py-24">
        <div className="mx-auto max-w-[1100px] px-4 md:px-6">
          <h2 className="text-center text-[clamp(28px,4vw,40px)] font-semibold tracking-[-0.02em]">How it works</h2>
          <p className="mx-auto mt-3 max-w-[520px] text-center text-[17px] text-[#5d5d5d]">Takes about 20 seconds for you. The rest is on us.</p>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} data-reveal style={{ ["--d" as string]: `${i * 80}ms` }} className="rounded-3xl bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-[#f4f4f4]">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{s.icon}</svg>
                </span>
                <h3 className="mt-5 text-[19px] font-semibold">{s.title}</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed text-[#5d5d5d]">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why it's different */}
      <section className="mx-auto max-w-[1100px] px-4 py-24 md:px-6">
        <div className="grid gap-10 md:grid-cols-2 md:items-start">
          <div>
            <h2 className="text-[clamp(28px,4vw,40px)] font-semibold leading-tight tracking-[-0.02em]">A complaint only closes when it&apos;s really fixed</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-[#5d5d5d]">
              On Indore&apos;s current app, people say complaints get marked &ldquo;resolved&rdquo; without any work being done. Here, every fix is checked four ways first.
            </p>
            <p className="mt-6 rounded-2xl bg-[#fdecea] px-4 py-3 text-[15px] text-[#8a1c12]">
              Fire, accident or someone in danger? The bot tells you to call <b>112</b> right away.
            </p>
          </div>
          <ul className="grid gap-3">
            {CHECKS.map(([t, d], i) => (
              <li key={t} data-reveal style={{ ["--d" as string]: `${i * 70}ms` }} className="flex gap-4 rounded-2xl border border-[#e5e5e5] p-5">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#e7f6f0] text-[#0b7a5c]">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                </span>
                <div>
                  <div className="text-[16px] font-semibold">{t}</div>
                  <p className="mt-0.5 text-[15px] leading-relaxed text-[#5d5d5d]">{d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Call to action */}
      <section className="px-4 pb-24 md:px-6">
        <div className="mx-auto max-w-[1100px] rounded-[32px] bg-[#0d0d0d] px-6 py-16 text-center text-white md:py-20">
          <h2 className="text-[clamp(28px,4.5vw,44px)] font-semibold tracking-[-0.02em]">Seen a problem? Report it now.</h2>
          <p className="mx-auto mt-3 max-w-[480px] text-[17px] text-white/70">Try it here in your browser, or message the bot on WhatsApp.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/try" className={`${pill} bg-white text-[#0d0d0d] hover:bg-[#ececec]`}>Try it now</Link>
            <a href="https://wa.me/15551740332" className={`${pill} border border-white/25 hover:bg-white/10`}>WhatsApp +1 555 174 0332</a>
          </div>
          <p className="mt-4 text-[13px] text-white/50">The WhatsApp number is a test number during the pilot.</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#f0f0f0]">
        <div className="mx-auto flex max-w-[1100px] flex-col gap-4 px-4 py-8 text-[13.5px] text-[#8f8f8f] md:flex-row md:items-center md:justify-between md:px-6">
          <p>Nagrik AI is a prototype for BUILD 2036 (TiE Global Summit). Not an official Indore Municipal Corporation service.</p>
          <div className="flex gap-5">
            <Link href="/try" className="hover:text-[#0d0d0d]">Try it</Link>
            <Link href="/map" className="hover:text-[#0d0d0d]">Live map</Link>
            <Link href="/officer" className="hover:text-[#0d0d0d]">Officer login</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
