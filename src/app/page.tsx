import Link from "next/link";

const STEPS = [
  { n: "01", t: "Send it like a text", b: "A photo, a voice note in Hindi or Hinglish, or a message on WhatsApp. No app, no form, no login." },
  { n: "02", t: "AI reads it, code routes it", b: "Sorted into 12 categories, then sent to the right IMC department and ward by plain code. The AI never decides the location." },
  { n: "03", t: "Fixes get proven", b: "An officer's “after” photo has to match the spot, the time and the problem before a complaint can close. The citizen gets the final say." },
];

const GUARDRAILS = [
  ["Location from the pin, not the AI", "Ward lookup on the official 85-ward map"],
  ["Emergencies go to 112", "A word check runs before any AI call"],
  ["Same problem, one ticket", "Reports within 50 m merge and count as votes"],
  ["Privacy first", "Phone numbers stored only as a one-way hash"],
];

export default function Home() {
  return (
    <main className="min-h-dvh bg-sand-light text-ink">
      {/* Nav */}
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 pt-[max(env(safe-area-inset-top),20px)] sm:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-forest font-serif text-lg text-sand">न</span>
          <span className="font-serif text-2xl leading-none text-forest">Nagrik AI</span>
        </Link>
        <Link href="/map" className="text-sm font-medium text-forest/80 transition hover:text-forest">Live map →</Link>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-14 sm:px-8 sm:pt-24">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-marigold-deep">Indore · WhatsApp-first civic complaints</p>
        <h1 className="mt-5 max-w-4xl text-[44px] font-semibold leading-[0.98] tracking-[-0.04em] text-forest sm:text-7xl lg:text-[88px]">
          Every pothole, heard. <span className="font-serif font-normal italic text-marigold-deep">Every fix, proven.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
          Citizens report problems the way they already talk: a WhatsApp photo or voice note. Nagrik AI sorts it, sends it to the right IMC department, and checks that the fix is real.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link href="/try" className="group inline-flex h-13 items-center gap-2 rounded-full bg-forest px-7 text-[15px] font-semibold text-sand-light shadow-[0_14px_30px_-14px_rgba(20,40,28,0.7)] transition hover:bg-forest-soft active:scale-[0.98]">
            Try the bot <span className="transition group-hover:translate-x-0.5">→</span>
          </Link>
          <Link href="/map" className="inline-flex h-13 items-center rounded-full bg-ivory px-7 text-[15px] font-semibold text-forest ring-1 ring-forest/15 transition hover:ring-forest/30 active:scale-[0.98]">
            See the live map
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-forest/10 bg-ivory">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-3 md:gap-8 md:py-20">
          {STEPS.map((s) => (
            <div key={s.n}>
              <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] text-marigold-deep">{s.n}{s.n === "03" && <span className="rounded-full bg-marigold/15 px-2 py-0.5 font-sans text-[10px] font-semibold tracking-normal text-marigold-deep">Coming next</span>}</div>
              <h3 className="mt-3 font-serif text-[28px] leading-tight text-forest">{s.t}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.b}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Guardrails */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-24">
        <div className="grid gap-10 md:grid-cols-[1fr_1.3fr] md:gap-16">
          <div>
            <h2 className="text-4xl font-semibold leading-[1.02] tracking-[-0.03em] text-forest sm:text-5xl">
              The AI looks. <span className="font-serif font-normal italic">Code decides.</span>
            </h2>
            <p className="mt-5 max-w-md text-[16px] leading-relaxed text-muted">
              AI is only used to understand the photo or voice note. Everything that matters (location, ward, department, deadline, closing a complaint) is decided by plain, checkable rules.
            </p>
          </div>
          <ul className="divide-y divide-forest/10 border-y border-forest/10">
            {GUARDRAILS.map(([t, b]) => (
              <li key={t} className="flex items-start gap-4 py-5">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-marigold" />
                <div>
                  <div className="text-[17px] font-semibold text-forest">{t}</div>
                  <div className="mt-0.5 text-[15px] text-muted">{b}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA band */}
      <section className="bg-forest text-sand-light">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-14 sm:px-8 md:flex-row md:items-center">
          <h2 className="font-serif text-4xl leading-tight sm:text-5xl">Try it in 20 seconds.</h2>
          <Link href="/try" className="inline-flex h-13 items-center gap-2 rounded-full bg-marigold px-7 text-[15px] font-semibold text-forest-deep transition hover:brightness-105 active:scale-[0.98]">
            Open the chat →
          </Link>
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-5 py-8 text-[13px] text-muted sm:px-8">
        Built for BUILD 2036 · Ward boundaries: OpenCity (CC0) · Map data © OpenStreetMap contributors
      </footer>
    </main>
  );
}
