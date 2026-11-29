import Link from "next/link";
import Image from "next/image";
import LiveBoard from "@/components/home/LiveBoard";
import StatesDemo from "@/components/home/StatesDemo";
import Reveal from "@/components/home/Reveal";
import AppTabBar from "@/components/AppTabBar";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import { waLink, WA_DISPLAY } from "@/lib/whatsapp";
import rajwada from "../../public/img/rajwada-indore-2.jpg";
import khan from "../../public/img/polluted-khan-river.jpg";
import mgRoad from "../../public/img/m-g-road-from-foot-overbridge-in.jpg";
import bus from "../../public/img/indore-city-bus.jpg";

const NAV = [["How it works", "#how"], ["Live", "#live"], ["Map", "/map"], ["Research", "/research"]] as const;

// Indore 311 Play Store reviews we read (280, 27 Nov 2026), grouped by keyword. See /research.
const REVIEWS = [
  ["App bugs and crashes", 81], ["Login and OTP trouble", 62], ["Slow resolution", 28], ["Complaint ignored", 26],
  ["Photo upload fails", 17], ["Marked resolved, not fixed", 15], ["Wrong category or place", 13],
] as const;
const MAX = 81;

const DEPARTMENTS = ["Health and Swachh Bharat Mission", "Public Works", "Electricity & Mechanical", "Water Works & Drainage", "Zonal Office"];

const TESTED = [
  ["34 of 37 clear photos", "sorted into the right problem type: 69 real photos from Indian cities, all 10 civic categories, labelled by us."],
  ["2 of 2 fake fixes caught", "an unfixed garbage photo and one taken 2.4 km away were flagged, not closed."],
  ["3.7 seconds", "from photo to filed ticket, including face and number-plate blurring. One local run."],
] as const;
const SAFE = [
  "Faces and number plates are blurred before any photo is public.",
  "Phone numbers are stored hashed and encrypted, never shown.",
  "Emergencies get “call 112” at once and are never filed.",
  "Data is stored in India, built for the DPDP Act 2023.",
];

const panel = "rounded-xl bg-[#222427]";
const muted = "text-[#9c9ea3]";

export default function Home() {
  return (
    <main className="room min-h-dvh pb-[76px] lg:pb-0">
      <Reveal />
      <AppTabBar active="home" />

      {/* ---------- Hero + how it works: the photograph stays while the right side scrolls ---------- */}
      <div className="relative lg:grid lg:grid-cols-[47%_53%]">
        <div className="relative h-[58svh] p-3 lg:sticky lg:top-0 lg:h-svh lg:p-5 lg:pr-0">
          <div className="relative h-full overflow-hidden rounded-xl bg-[#222427]">
            <Image src={rajwada} alt="The carved facade of Rajwada palace in Indore" fill priority quality={55} sizes="(min-width: 1024px) 47vw, 100vw" className="drift object-cover object-[50%_30%] opacity-80 grayscale" />
          </div>
        </div>

        <div className="relative">
          {/* Nav */}
          <nav className="absolute right-0 top-0 z-20 flex items-center gap-1 p-3 text-[15px] max-lg:fixed max-lg:left-0 max-lg:justify-between lg:gap-2 lg:p-5 lg:pr-8">
            <Link href="/" className="rounded-full bg-[#18191b]/70 px-3 py-2 font-medium lg:hidden">nagrik</Link>
            <div className="flex items-center gap-1 lg:gap-2">
              {NAV.map(([label, href]) => (
                <Link key={label} href={href} className="hidden rounded-full px-3 py-2 text-[#eff0f1]/90 transition hover:bg-[#2b2d31] lg:inline-flex">{label}</Link>
              ))}
              <a href={waLink()} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" className="press hidden items-center gap-1.5 rounded-full bg-[#25d366] px-4 py-2 font-medium text-[#0b3d1f] hover:bg-[#1fbe5b] lg:inline-flex"><WhatsAppIcon className="h-4 w-4" />WhatsApp</a>
              <Link href="/try" className="press rounded-full bg-[#ff4a1f] px-4 py-2 font-medium text-[#18191b] hover:bg-[#ff6a45]">Try the bot</Link>
            </div>
          </nav>

          {/* First screen, right half */}
          <section className="relative flex min-h-[42svh] flex-col justify-between px-5 pb-10 pt-8 lg:h-svh lg:px-8 lg:pb-10 lg:pt-0">
            <p className="text-[clamp(20px,1.2rem+0.6vw,26px)] leading-[1.35] lg:mt-[40svh] lg:max-w-[26ch] lg:self-center">
              Report civic problems on WhatsApp, anywhere in India. They stay open until the fix is proven.
            </p>
            <h1 className="wordmark pointer-events-none mt-10 text-[21vw] lg:absolute lg:bottom-10 lg:right-8 lg:mt-0 lg:text-[clamp(120px,12vw,200px)] lg:[margin-left:-10vw]">
              nagrik
            </h1>
          </section>

          {/* How it works: call and response */}
          <section id="how" className="scroll-mt-6 px-5 pb-32 pt-24 lg:px-8 lg:pt-40">
            <h2 data-reveal className="text-[28px] leading-tight tracking-[-0.03em]">How it works</h2>
            <p className={`mt-2 text-[15px] ${muted}`}>An example conversation, the same as on WhatsApp.</p>

            <div className="mt-14 grid max-w-[560px] gap-[88px]">
              <div data-reveal>
                <p className="text-[20px] font-medium">First, send what you see.</p>
                <div className={`${panel} mt-4 p-5`}>
                  <div className="flex items-center justify-between gap-3 rounded-full bg-[#2b2d31] py-2 pl-4 pr-2 text-[16px]">
                    <span>Rajwada ke paas 3 din se kachra pada hai, badbu aa rahi hai</span>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#ff4a1f] text-[#18191b]" aria-hidden>
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
                    </span>
                  </div>
                </div>
                <div data-ui className="ml-0 mt-6 rounded-xl bg-[#2b2d31] p-5 text-[16px] leading-relaxed sm:ml-14">
                  I understood: <b className="font-medium">garbage has been lying near Rajwada for three days</b> and it smells.<br />This looks like a <b className="font-medium">garbage pile</b>. Now tell me where it is.
                  <p className={`mt-3 text-[14px] ${muted}`}>A photo works too: the bot says what it sees in it. A selfie or &ldquo;hi&rdquo; is never filed.</p>
                </div>
              </div>

              <div data-reveal>
                <p className="text-[20px] font-medium">Then drop a pin.</p>
                <div className={`${panel} mt-4 flex items-center gap-4 p-5`}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#2b2d31]">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></svg>
                  </span>
                  <div><div className="text-[16px] font-medium">Rajwada, Indore</div><div className={`text-[14px] tabular-nums ${muted}`}>22.7186, 75.8551</div></div>
                </div>
                <div data-ui className="ml-0 mt-6 rounded-xl bg-[#2b2d31] p-5 sm:ml-14">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[24px] tracking-[-0.02em] tabular-nums">NGR-0021</span>
                    <span className="rounded-full bg-[#3a3c41] px-3 py-1 text-[13px]">Open</span>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-[15px]">
                    <div className="col-span-2"><dt className={muted}>Routed to</dt><dd>Indore Municipal Corporation · Health (Swachh Bharat Mission)</dd></div>
                    <div><dt className={muted}>Ward</dt><dd>58, Emli Bazaar</dd></div>
                    <div><dt className={muted}>Filed</dt><dd>Today, 3:15 pm</dd></div>
                    <div><dt className={muted}>Fix by</dt><dd>Tomorrow, 3:15 pm</dd></div>
                    <div><dt className={muted}>If not fixed</dt><dd>IMC Commissioner</dd></div>
                  </dl>
                  <div className="mt-4 flex items-center justify-center gap-2 rounded-full bg-[#25d366] py-2.5 text-[15px] font-medium text-[#0b3d1f]">
                    <WhatsAppIcon className="h-4 w-4" /> Send it to them from your WhatsApp
                  </div>
                  <p className={`mt-2 text-[13.5px] ${muted}`}>The message is ready, with the photo, map pin, deadline and a link where they upload the fix photo. Anywhere in India: a city corporation, a town council or a gram panchayat.</p>
                </div>
              </div>

              <div data-reveal>
                <p className="text-[20px] font-medium">Last, the fix comes back to you.</p>
                <div className={`${panel} mt-4 p-5 text-[16px]`}>Whoever fixes it uploads an after photo from the spot, or you send one yourself.</div>
                <div data-ui className="mt-6 rounded-xl bg-[#2b2d31] p-5 sm:ml-14 lg:w-[min(680px,calc(53vw-120px))]">
                  <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
                    <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-[#222427] sm:aspect-auto">
                      <Image src={khan} alt="Before: rubbish in the Khan river, Indore" fill sizes="180px" className="object-cover grayscale" />
                      <span className="absolute bottom-2 left-2 rounded-full bg-[#18191b]/80 px-2.5 py-1 text-[13px]">Citizen&apos;s photo</span>
                    </div>
                    <div>
                      <div className="text-[18px] font-medium">Fix check</div>
                      <ul className="mt-3 grid gap-2.5 text-[15px]">
                        {[["Same place", "12 m from the complaint"], ["Taken after", "the complaint was filed"], ["Problem gone", "AI compared before and after"], ["New photo", "not reused from another complaint"]].map(([a, b]) => (
                          <li key={a} className="flex gap-3"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#12331f] text-[#6fdc8c]"><svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg></span><span><b className="font-medium">{a}</b> <span className={muted}>· {b}</span></span></li>
                        ))}
                      </ul>
                      <p className="mt-4 text-[15px]">Then the citizen is asked: <b className="font-medium">is it really fixed?</b> A &ldquo;no&rdquo; reopens it.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* ---------- One complaint, three states (live middle row) ---------- */}
      <section className="px-5 py-32 lg:px-8 lg:py-44">
        <div className="mx-auto max-w-[1240px]">
          <h2 data-reveal className="text-[clamp(26px,1.3rem+1.2vw,32px)] tracking-[-0.03em] md:ml-[25%] md:pl-8">One complaint, three states</h2>
          <p className={`mt-2 text-[15px] md:ml-[25%] md:pl-8 ${muted}`}>Answer the middle one yourself.</p>
          <div data-reveal className="mt-16"><StatesDemo /></div>
        </div>
      </section>

      {/* ---------- The problem: bars standing on the edge ---------- */}
      <section className="relative flex min-h-[90svh] flex-col bg-[#eff0f1] text-[#18191b]">
        <div className="px-5 pt-16 lg:px-8 lg:pt-20">
          <div className="text-[clamp(88px,10vw,168px)] font-light leading-[0.85] tracking-[-0.05em] tabular-nums">189/280</div>
          <h2 className="mt-4 max-w-[24ch] text-[28px] leading-tight tracking-[-0.03em]">Indore 311 reviews are 1 or 2 stars</h2>
          <p className="mt-3 max-w-[54ch] text-[16px] leading-relaxed text-[#55585e]">
            The city&apos;s official complaint app is rated 3.4 stars from 8,900 reviews. We read 280. The orange bar is the one we set out to fix.{" "}
            <Link href="/research" className="text-[#18191b] underline underline-offset-4">See the research</Link>
          </p>
        </div>
        <div data-ui className="mt-auto hidden h-[46vh] grid-cols-7 items-end gap-2 pt-10 md:grid">
          {REVIEWS.map(([label, n]) => (
            <div key={label} tabIndex={0} data-hot={label.startsWith("Marked") ? "" : undefined} className="bar relative bg-[#c9cbcf] outline-none" style={{ height: `${Math.max(8, (n / MAX) * 100)}%` }} aria-label={`${label}: ${n} reviews`}>
              <span className={`absolute -top-9 left-3 text-[clamp(20px,2vw,30px)] tabular-nums ${label.startsWith("Marked") || n >= 62 ? "" : "tip"}`}>{n}</span>
              <span className="absolute bottom-3 left-3 right-3 text-[14px] leading-snug">{label}</span>
            </div>
          ))}
        </div>
        <div data-ui className="mt-10 grid gap-4 px-5 pb-12 md:hidden">
          {REVIEWS.map(([label, n]) => (
            <div key={label}>
              <div className="flex justify-between text-[15px]"><span>{label}</span><span className="tabular-nums">{n}</span></div>
              <div className={`mt-1.5 h-3 ${label.startsWith("Marked") ? "bg-[#ff4a1f]" : "bg-[#c9cbcf]"}`} style={{ width: `${Math.max(6, (n / MAX) * 100)}%` }} />
            </div>
          ))}
        </div>
      </section>

      {/* ---------- The live thing: real complaints ---------- */}
      <section id="live" className="scroll-mt-6 px-5 py-32 lg:px-8 lg:py-44">
        <div className="mx-auto grid max-w-[1240px] grid-cols-1 gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div data-reveal>
            <h2 className="text-[clamp(26px,1.3rem+1.2vw,32px)] tracking-[-0.03em]">Open right now</h2>
            <p className={`mt-3 max-w-[36ch] text-[17px] leading-relaxed ${muted}`}>Real complaints from the database, with their ward and status. Tap one for details.</p>
            <Link href="/map" className="mt-6 inline-flex text-[16px] font-medium underline underline-offset-4 hover:text-[#ff4a1f]">Open the live map</Link>
            <div className="relative mt-10 hidden aspect-[4/3] overflow-hidden rounded-xl bg-[#222427] lg:block">
              <Image src={mgRoad} alt="MG Road in Indore at night under a line of streetlights" fill sizes="30vw" className="object-cover opacity-80 grayscale" />
            </div>
          </div>
          <div data-reveal className="min-w-0" style={{ ["--d" as string]: "90ms" }}><LiveBoard /></div>
        </div>
      </section>

      {/* ---------- Where it goes: one quiet row ---------- */}
      <section className="px-5 py-[120px] lg:px-8">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <span className={`shrink-0 text-[18px] ${muted}`}>In Indore, routed to IMC&apos;s</span>
          {DEPARTMENTS.map((d, i) => <span key={d} data-reveal style={{ ["--d" as string]: `${i * 70}ms` }} className="text-[clamp(18px,1.2vw,22px)]">{d}</span>)}
        </div>
      </section>

      {/* ---------- Practical details ---------- */}
      <section className="px-5 py-24 lg:px-8">
        <div className="relative mx-auto mb-24 aspect-[21/9] max-w-[1240px] overflow-hidden rounded-xl bg-[#222427]">
          <Image src={bus} alt="An Indore city bus passing the Krishnapura chhatris" fill sizes="(min-width: 1240px) 1240px, 100vw" className="object-cover opacity-80 grayscale" />
        </div>
        <div className="mx-auto grid max-w-[1240px] gap-16 md:grid-cols-2">
          <div>
            <h2 className="text-[28px] tracking-[-0.03em]">Tested so far</h2>
            <ul className="mt-6 grid gap-5 text-[17px] leading-relaxed">
              {TESTED.map(([a, b], i) => <li key={a} data-reveal style={{ ["--d" as string]: `${i * 70}ms` }}><span className="font-medium">{a}</span> <span className={muted}>{b}</span></li>)}
            </ul>
            <p className={`mt-6 text-[15px] ${muted}`}>Our own tests. Tests anyone outside the team can run are next.</p>
          </div>
          <div>
            <h2 className="text-[28px] tracking-[-0.03em]">Safe by design</h2>
            <ul className="mt-6 grid gap-5 text-[17px] leading-relaxed">
              {SAFE.map((t, i) => <li key={t} data-reveal style={{ ["--d" as string]: `${i * 70}ms` }}>{t}</li>)}
            </ul>
            <p className={`mt-6 text-[15px] ${muted}`}>The AI only reads the problem. Plain code decides the ward, the department and the deadline.</p>
          </div>
        </div>
      </section>

      {/* ---------- Close: one sentence, one action ---------- */}
      <section className="px-5 pb-[20svh] pt-[30svh] lg:px-8">
        <div className="mx-auto max-w-[1240px]">
          <p data-reveal className="max-w-[34ch] text-[22px] leading-snug">Seen something broken on your street? Send it now. It takes about twenty seconds.</p>
          <div className="mt-6 flex flex-wrap items-center gap-6">
            <Link href="/try" className="press inline-flex h-11 items-center rounded-full bg-[#ff4a1f] px-5 text-[16px] font-medium text-[#18191b] hover:bg-[#ff6a45]">Try the bot</Link>
            <a href={waLink()} target="_blank" rel="noopener noreferrer" className="press inline-flex h-11 items-center gap-2 rounded-full bg-[#25d366] px-5 text-[16px] font-medium text-[#0b3d1f] hover:bg-[#1fbe5b]"><WhatsAppIcon />Chat on WhatsApp</a>
            <span className={`text-[14px] ${muted}`}>{WA_DISPLAY} · test number: replies only to registered testers for now</span>
          </div>
        </div>
      </section>

      {/* ---------- Footer: a single quiet line ---------- */}
      <footer className="px-5 pb-8 lg:px-8">
        <div className={`mx-auto grid max-w-[1240px] gap-2 text-[14px] md:grid-cols-[1fr_auto_1fr] md:items-baseline ${muted}`}>
          <span>Nagrik AI, a prototype for BUILD 2036</span>
          <span className="flex flex-wrap gap-6 text-[#eff0f1]">
            <Link href="/try" className="hover:text-[#ff4a1f]">Try</Link>
            <Link href="/map" className="hover:text-[#ff4a1f]">Map</Link>
            <Link href="/research" className="hover:text-[#ff4a1f]">Research</Link>
            <Link href="/officer" className="hover:text-[#ff4a1f]">Officer</Link>
          </span>
          <span className="md:text-right">Not an official IMC service · 2026</span>
        </div>
        <p className={`mx-auto mt-4 max-w-[1240px] text-[13px] ${muted}`}>
          Photos: <a href="https://commons.wikimedia.org/w/index.php?curid=55893354" className="underline underline-offset-2">Rajwada, Indore</a> by Dusanesurbhi, CC BY-SA 4.0; <a href="https://commons.wikimedia.org/w/index.php?curid=8741900" className="underline underline-offset-2">Polluted Khan River</a> and <a href="https://commons.wikimedia.org/w/index.php?curid=8741963" className="underline underline-offset-2">Indore City Bus</a> by Abhishek Mishra, CC BY-SA 3.0; <a href="https://commons.wikimedia.org/w/index.php?curid=11921188" className="underline underline-offset-2">M G Road from foot overbridge</a> by Prateek Karandikar, CC BY-SA 4.0; via Wikimedia Commons, in greyscale.
        </p>
      </footer>
    </main>
  );
}
