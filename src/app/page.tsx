import Link from "next/link";
import Image from "next/image";
import LiveBoard from "@/components/home/LiveBoard";
import HeroTicket from "@/components/home/HeroTicket";
import Reveal from "@/components/home/Reveal";
import rajwada from "../../public/img/rajwada-indore-2.jpg";
import khan from "../../public/img/polluted-khan-river.jpg";
import chhatri from "../../public/img/krishnapura-chhatri-on-khan-riverbank.jpg";
import bus from "../../public/img/indore-city-bus.jpg";
import mgRoad from "../../public/img/m-g-road-from-foot-overbridge-in.jpg";

const TABS = [["Home", "/"], ["How it works", "#how"], ["Live map", "/map"], ["Research", "/research"]] as const;

const FEATURES = [
  ["WhatsApp, no app", "Nothing to install", "M7 4h10v16H7z M11 17h2"],
  ["Hindi voice notes", "Or Hinglish, or text", "M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z M18 11a6 6 0 0 1-12 0 M12 17v3"],
  ["85 wards mapped", "Right office, by code", "M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21Z"],
  ["24-hour target", "IMC's own promise", "M12 7v5l3 2 M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"],
  ["Fix is checked", "Before it closes", "M20 6 9 17l-5-5"],
] as const;

const PROBLEM = [
  ["3.4★", "Indore 311, the city's official app, from 8,900 Google Play reviews.", "Google Play", "https://play.google.com/store/apps/details?id=com.everythingcivic.indore&hl=en_IN"],
  ["189/280", "recent reviews we read were 1–2 stars: crashes, OTP trouble, slow fixes.", "Our review study", "/research"],
  ["15", "of them say complaints were marked resolved without being fixed.", "Our review study", "/research"],
] as const;

const BUILT = [
  { title: "The WhatsApp bot", text: "Send a photo, a Hindi voice note or a message. AI reads it and files a ticket with the ward, department and deadline.", cta: "Try the bot", href: "/try", img: mgRoad, alt: "MG Road in Indore at night" },
  { title: "The live public map", text: "Every complaint across Indore's 85 wards, with its status. Overdue ones turn red, so nothing hides.", cta: "Open the map", href: "/map", img: rajwada, alt: "Rajwada palace, Indore" },
  { title: "The officer app", text: "Officers upload an after photo. It's checked for place, time, reuse and whether the problem is gone.", cta: "Open the officer view", href: "/officer", img: bus, alt: "An Indore city bus by the Krishnapura chhatris" },
];

const STEPS = [
  ["Send it", "Photo, voice note or text on WhatsApp, plus your location. About 20 seconds."],
  ["It's routed", "AI names the problem. Code finds the ward and IMC department, and sets the 24-hour target."],
  ["It's tracked", "The complaint appears on the public map. Overdue ones are shown in red."],
  ["It's checked", "The officer's after photo must pass four checks, then you confirm it's really fixed."],
] as const;

const CHECKS = [
  ["Same place", "Taken within 50 metres of your complaint."],
  ["Taken after", "Newer than your complaint, so old photos fail."],
  ["Problem gone", "AI compares before and after. Reused photos are caught."],
  ["Your answer", "You're asked: is it really fixed? Say no, and it reopens."],
] as const;

const RESULTS = [
  ["34/37", "clear photos sorted right", "69 real photos from Indian cities, all 10 civic categories. Labelled by us; an outside labeller is next."],
  ["2/2", "fake fixes caught", "An unfixed garbage photo and one taken 2.4 km away were flagged, not closed."],
  ["3.7s", "photo to filed ticket", "Including AI reading, ward lookup and face and plate blurring. One local run."],
] as const;

const PRIVACY = [
  "Faces and number plates blurred before any photo is public",
  "Phone numbers hashed and encrypted, never shown",
  "Emergencies get “call 112” right away",
  "Data stored in India, built for the DPDP Act 2023",
];

const CREDITS = [
  ["Rajwada, Indore", "Dusanesurbhi", "CC BY-SA 4.0", "https://commons.wikimedia.org/w/index.php?curid=55893354"],
  ["Polluted Khan River", "Abhishek727 Abhishek Mishra", "CC BY-SA 3.0", "https://commons.wikimedia.org/w/index.php?curid=8741900"],
  ["Krishnapura Chhatri on Khan Riverbank", "Abhishek727 Abhishek Mishra", "CC BY-SA 3.0", "https://commons.wikimedia.org/w/index.php?curid=8741920"],
  ["Indore City Bus", "Abhishek727 Abhishek Mishra", "CC BY-SA 3.0", "https://commons.wikimedia.org/w/index.php?curid=8741963"],
  ["M G Road from foot overbridge, Indore", "Prateek Karandikar", "CC BY-SA 4.0", "https://commons.wikimedia.org/w/index.php?curid=11921188"],
];

const wrap = "mx-auto max-w-[1240px] px-4 md:px-8";
const Icon = ({ d, className = "h-5 w-5" }: { d: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

export default function Home() {
  return (
    <main className="bg-sand-light text-ink">
      <Reveal />

      {/* ---------- Hero: Indore in navy, the promise in light type ---------- */}
      <section className="p-2 md:p-3">
        <div className="relative isolate flex min-h-[calc(100svh-16px)] flex-col overflow-hidden rounded-[28px] bg-forest text-sand-light md:min-h-[calc(100svh-24px)]">
          <Image src={rajwada} alt="" fill priority sizes="100vw" className="drift -z-20 object-cover object-[50%_30%] opacity-90 grayscale" />
          <div className="absolute inset-0 -z-10 bg-forest/55 mix-blend-multiply" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-forest via-forest/45 to-forest/10" />

          {/* Nav */}
          <nav className="flex items-center justify-between gap-3 p-4 md:p-6">
            <Link href="/" className="flex items-center gap-2.5 text-[17px] font-medium">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-sand-light text-[14px] font-semibold text-forest">न</span>
              Nagrik AI
            </Link>
            <div className="glass hidden items-center gap-1 rounded-full p-1 md:flex">
              {TABS.map(([label, href], i) => (
                <Link key={label} href={href} className={`rounded-full px-4 py-1.5 text-[14px] transition ${i === 0 ? "bg-sand-light text-forest" : "text-sand-light/85 hover:bg-sand-light/10"}`}>{label}</Link>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Link href="/map" className="glass grid h-10 w-10 place-items-center rounded-full md:hidden" aria-label="Live map"><Icon d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21Z" /></Link>
              <Link href="/try" className="rounded-full bg-sand-light px-4 py-2 text-[14px] font-medium text-forest transition hover:bg-ivory">Try the bot</Link>
            </div>
          </nav>

          {/* Live card */}
          <div className="absolute right-6 top-24 hidden lg:block"><HeroTicket /></div>

          {/* Headline */}
          <div className="mt-auto px-5 pb-8 md:px-8 md:pb-10">
            <h1 className="display max-w-[14ch] text-[clamp(48px,7.4vw,112px)]">Civic problems, fixed for real.</h1>
            <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <p className="max-w-[46ch] text-[16px] leading-relaxed text-sand-light/80 md:text-[17px]">
                Indore&apos;s citizens report on WhatsApp in Hindi or English. Nagrik AI sends it to the right office, and it only closes when the fix is proven.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/try" className="press inline-flex h-12 items-center gap-2 rounded-full bg-sand-light px-6 text-[15px] font-medium text-forest hover:bg-ivory">Report a problem <span aria-hidden>→</span></Link>
                <Link href="/map" className="press inline-flex h-12 items-center rounded-full border border-sand-light/30 px-6 text-[15px] font-medium hover:bg-sand-light/10">See the live map</Link>
              </div>
            </div>

            {/* Feature strip */}
            <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-sand-light/20 pt-6 sm:grid-cols-3 lg:grid-cols-5">
              {FEATURES.map(([t, s, d]) => (
                <div key={t} className="flex items-start gap-3">
                  <Icon d={d} className="mt-0.5 h-5 w-5 shrink-0 text-sand-light/80" />
                  <div><div className="text-[14px] font-medium">{t}</div><div className="text-[13px] text-sand-light/60">{s}</div></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- The problem ---------- */}
      <section id="problem" className={`${wrap} scroll-mt-6 py-24 md:py-32`}>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr]">
          <div data-reveal>
            <p className="text-[14px] font-medium text-marigold-deep">The problem</p>
            <h2 className="display mt-3 text-[clamp(36px,4.6vw,64px)]">Indore has a complaint app. People don&apos;t trust it.</h2>
            <p className="mt-5 max-w-[46ch] text-[17px] leading-relaxed text-muted">The official 311 app promises a 24-hour fix. Reviews tell another story: login trouble, crashes, and complaints closed without any work done.</p>
          </div>
          <div className="grid gap-3">
            {PROBLEM.map(([fig, what, src, href], i) => (
              <div key={fig} data-reveal style={{ ["--d" as string]: `${i * 80}ms` }} className="flex flex-col gap-3 rounded-[22px] bg-ivory p-6 sm:flex-row sm:items-center sm:gap-8">
                <div className="display w-[190px] shrink-0 text-[56px] text-forest">{fig}</div>
                <div>
                  <p className="text-[16.5px] leading-relaxed">{what}</p>
                  <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="mt-2 inline-block text-[13.5px] text-muted underline underline-offset-4 hover:text-ink">Source: {src}</a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- What we built ---------- */}
      <section className="bg-forest py-24 text-sand-light md:py-32">
        <div className={wrap}>
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div data-reveal>
              <p className="text-[14px] font-medium text-marigold">What we built</p>
              <h2 className="display mt-3 max-w-[16ch] text-[clamp(36px,4.6vw,64px)]">Three parts, one loop. All live.</h2>
            </div>
            <p className="max-w-[40ch] text-[16px] leading-relaxed text-sand-light/70">Open each one and try it. The officer view needs the demo passcode we share with judges.</p>
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {BUILT.map((b, i) => (
              <Link key={b.title} href={b.href} data-reveal style={{ ["--d" as string]: `${i * 90}ms` }} className="group overflow-hidden rounded-[24px] bg-forest-soft transition hover:-translate-y-1">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image src={b.img} alt={b.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover grayscale transition duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-forest/40 mix-blend-multiply" />
                </div>
                <div className="p-6">
                  <h3 className="text-[20px] font-medium">{b.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-sand-light/70">{b.text}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-medium text-marigold">{b.cta} <span className="transition group-hover:translate-x-1">→</span></span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Live complaints ---------- */}
      <section id="board" className={`${wrap} scroll-mt-6 py-24 md:py-32`}>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div data-reveal>
            <p className="text-[14px] font-medium text-marigold-deep">Live</p>
            <h2 className="display mt-3 text-[clamp(36px,4.6vw,64px)]">Happening now in Indore</h2>
          </div>
          <Link href="/map" className="press inline-flex h-11 w-fit items-center rounded-full border border-forest/20 px-5 text-[15px] font-medium hover:bg-ivory">View all on the map →</Link>
        </div>
        <div data-reveal className="mt-10"><LiveBoard /></div>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how" className={`${wrap} scroll-mt-6 pb-24 md:pb-32`}>
        <div data-reveal>
          <p className="text-[14px] font-medium text-marigold-deep">How it works</p>
          <h2 className="display mt-3 max-w-[18ch] text-[clamp(36px,4.6vw,64px)]">Twenty seconds for you. The rest is on us.</h2>
        </div>
        <ol className="mt-14 grid gap-3 md:grid-cols-4">
          {STEPS.map(([t, d], i) => (
            <li key={t} data-reveal style={{ ["--d" as string]: `${i * 80}ms` }} className="rounded-[22px] bg-ivory p-6">
              <span className="display block text-[44px] text-marigold-deep">{i + 1}</span>
              <h3 className="mt-6 text-[19px] font-medium">{t}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- The fix check ---------- */}
      <section className="px-2 md:px-3">
        <div className="grid overflow-hidden rounded-[28px] bg-forest text-sand-light lg:grid-cols-2">
          <div className="relative min-h-[320px]">
            <Image src={khan} alt="Rubbish floating in the Khan river below old chhatris in Indore" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover grayscale" />
            <div className="absolute inset-0 bg-forest/45 mix-blend-multiply" />
          </div>
          <div className="p-8 md:p-14">
            <p className="text-[14px] font-medium text-marigold">What&apos;s new</p>
            <h2 className="display mt-3 text-[clamp(34px,4vw,56px)]">It only closes when it&apos;s really fixed.</h2>
            <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed text-sand-light/70">Every &ldquo;fixed&rdquo; photo from an officer is checked four ways before the citizen is even asked.</p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {CHECKS.map(([t, d]) => (
                <li key={t} className="rounded-[18px] bg-forest-soft p-5">
                  <div className="flex items-center gap-2 text-[16px] font-medium"><Icon d="M20 6 9 17l-5-5" className="h-4 w-4 text-marigold" />{t}</div>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-sand-light/70">{d}</p>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[14.5px] text-sand-light/70">Fire, accident or someone in danger? The bot says <b className="text-sand-light">call 112</b> straight away.</p>
          </div>
        </div>
      </section>

      {/* ---------- Results ---------- */}
      <section id="results" className={`${wrap} scroll-mt-6 py-24 md:py-32`}>
        <div className="grid gap-12 lg:grid-cols-[1fr_2fr]">
          <div data-reveal>
            <p className="text-[14px] font-medium text-marigold-deep">Results so far</p>
            <h2 className="display mt-3 text-[clamp(36px,4.6vw,64px)]">Tested, and honest about it.</h2>
            <p className="mt-5 text-[16px] leading-relaxed text-muted">Our own tests so far. Tests anyone outside the team can run come next.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {RESULTS.map(([fig, what, note], i) => (
              <div key={fig} data-reveal style={{ ["--d" as string]: `${i * 80}ms` }} className="rounded-[22px] bg-ivory p-6">
                <div className="display text-[56px] text-forest">{fig}</div>
                <div className="mt-3 text-[16px] font-medium">{what}</div>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{note}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-wrap gap-2">
          {PRIVACY.map((t) => (
            <span key={t} className="inline-flex items-center gap-2 rounded-full bg-ivory px-4 py-2.5 text-[14.5px]">
              <Icon d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z" className="h-4 w-4 text-forest" />{t}
            </span>
          ))}
        </div>
      </section>

      {/* ---------- Call to action ---------- */}
      <section className="px-2 pb-2 md:px-3 md:pb-3">
        <div className="relative isolate overflow-hidden rounded-[28px] bg-forest px-6 py-24 text-center text-sand-light md:py-32">
          <Image src={chhatri} alt="" fill sizes="100vw" className="-z-20 object-cover grayscale" />
          <div className="absolute inset-0 -z-10 bg-forest/75" />
          <h2 className="display mx-auto max-w-[16ch] text-[clamp(40px,5.6vw,84px)]">Seen a problem? Send it.</h2>
          <p className="mx-auto mt-5 max-w-[46ch] text-[17px] text-sand-light/75">Try it in your browser now, or message the bot on WhatsApp (test number during the pilot).</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/try" className="press inline-flex h-12 items-center gap-2 rounded-full bg-sand-light px-6 text-[15px] font-medium text-forest hover:bg-ivory">Try the bot <span aria-hidden>→</span></Link>
            <a href="https://wa.me/15551740332" className="press inline-flex h-12 items-center rounded-full border border-sand-light/30 px-6 text-[15px] font-medium hover:bg-sand-light/10">WhatsApp +1 555 174 0332</a>
          </div>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className={`${wrap} py-10 text-[13.5px] text-muted`}>
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-[46ch]">
            <div className="flex items-center gap-2 text-[16px] font-medium text-ink"><span className="grid h-7 w-7 place-items-center rounded-full bg-forest text-[12px] text-sand-light">न</span>Nagrik AI</div>
            <p className="mt-3 leading-relaxed">A prototype for BUILD 2036 (TiE Global Summit). Not an official Indore Municipal Corporation service.</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 font-medium text-ink">
            <Link href="/try" className="hover:underline">Try the bot</Link>
            <Link href="/map" className="hover:underline">Live map</Link>
            <Link href="/research" className="hover:underline">Research</Link>
            <Link href="/officer" className="hover:underline">Officer login</Link>
          </div>
        </div>
        <p className="mt-8 leading-relaxed">
          Photos:{" "}
          {CREDITS.map(([t, by, lic, page], i) => (
            <span key={t}><a href={page} className="underline underline-offset-2">{t}</a> by {by}, {lic}{i < CREDITS.length - 1 ? "; " : ", via Wikimedia Commons, tinted. "}</span>
          ))}
          Wards: OpenCity (CC0). Map © OpenStreetMap contributors.
        </p>
      </footer>
    </main>
  );
}
