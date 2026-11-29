import Link from "next/link";
import Image from "next/image";
import LiveBoard from "@/components/home/LiveBoard";
import StatesDemo from "@/components/home/StatesDemo";
import Reveal from "@/components/home/Reveal";
import NavLinks from "@/components/home/NavLinks";
import AppTabBar from "@/components/AppTabBar";
import AppInstall from "@/components/AppInstall";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import { Win, PixelIcon, Bit } from "@/components/Pixel";
import { waLink, WA_DISPLAY } from "@/lib/whatsapp";
import khan from "../../public/img/polluted-khan-river.jpg";

const NAV = [["How it works", "#how"], ["Example", "#demo"], ["Live", "#live"], ["Map", "/map"], ["Research", "/research"]] as const;

const STEPS = [
  { icon: "chat", title: "You send it", text: "Take a photo, record a voice note in Hindi, or type a message on WhatsApp. One tap shares where it is." },
  { icon: "brain", title: "AI gets it", text: "It works out the problem and tells you back in plain words, so you know it understood. Selfies and “hi” are ignored." },
  { icon: "office", title: "Right office", text: "It finds the ward and the office in charge, anywhere in India, and sets a deadline. One tap sends it to them on WhatsApp." },
  { icon: "eye", title: "Proof of fix", text: "To close it, the office uploads a new photo from the same spot. AI checks the problem is really gone. Then you have the final say." },
] as const;

// Indore 311 Play Store reviews we read (280, 27 Nov 2026), grouped by keyword. See /research.
const REVIEWS = [
  ["App bugs and crashes", 81], ["Login and OTP trouble", 62], ["Slow resolution", 28], ["Complaint ignored", 26],
  ["Photo upload fails", 17], ["Marked resolved, not fixed", 15], ["Wrong category or place", 13],
] as const;
const MAX = 81;

const RESULTS = [
  ["34/37", "photos put in the right category", "Real photos from Indian cities, all 10 problem types (51/69 counting blurry ones). Labelled by us; an outside check is next."],
  ["3/3", "fake fixes caught", "A photo with the garbage still there, one taken 2.4 km away, and a reused photo. All flagged, none closed."],
  ["3.7s", "from photo to ticket", "Including the AI reading it, finding the ward and blurring faces and number plates. One local run."],
] as const;

const SAFE = [
  ["shield", "Faces and number plates are blurred before any photo is public."],
  ["shield", "Phone numbers are locked away (hashed and encrypted) and never shown."],
  ["warn", "If someone is hurt, it says “call 112” at once instead of filing."],
  ["pin", "Data stays in India, built for India’s data protection law (DPDP Act 2023)."],
] as const;

const wrap = "mx-auto max-w-[1200px] px-4 md:px-8";

export default function Home() {
  return (
    <main className="min-h-dvh bg-[#F4F6F1] pb-[76px] text-[#12372A] lg:pb-0">
      <Reveal />
      <AppTabBar active="home" />

      {/* ---------- Top bar ---------- */}
      <header className="sticky top-0 z-30 border-b-2 border-[#12372A] bg-[#F4F6F1]/95 backdrop-blur">
        <div className={`${wrap} flex h-14 items-center justify-between gap-3`}>
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center border-2 border-[#12372A] bg-[#8BCB4A] text-[15px] font-semibold">न</span>
            <span className="font-pixel whitespace-nowrap text-[18px] font-bold sm:text-[20px]">NAGRIK AI</span>
          </Link>
          <NavLinks items={NAV} />
          <div className="flex items-center gap-2">
            <a href={waLink()} target="_blank" rel="noopener noreferrer" title="During the pilot the WhatsApp number is a Meta test number: it only replies to registered testers. This web chat is the same bot." className="px-btn hidden h-10 bg-[#25d366] px-3 text-[15px] text-[#0b3d1f] md:inline-flex"><WhatsAppIcon className="h-4 w-4" />WhatsApp</a>
            <Link href="/try" className="px-btn h-10 whitespace-nowrap bg-[#8BCB4A] px-3 text-[14px] sm:px-4 sm:text-[15px]">Try it now</Link>
          </div>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        <div className="dither dither-fade pointer-events-none absolute inset-x-0 top-0 h-[560px]" aria-hidden />
        <div className={`${wrap} relative pb-16 pt-14 text-center md:pb-24 md:pt-20`}>
          <div className="mx-auto w-fit">
            <Win title="nagrik_news.txt" bodyClass="px-4 py-2.5">
              <Bit>BUILD 2036 · Made in Indore, for India</Bit>
            </Win>
          </div>
          <h1 className="font-pixel mx-auto mt-10 max-w-[24ch] text-balance text-[clamp(32px,4.8vw,68px)] font-bold leading-[1.05] tracking-[-0.04em]">
            Report it on WhatsApp.<br /> It can&apos;t be closed until it&apos;s fixed.
          </h1>
          <p className="mx-auto mt-6 max-w-[56ch] text-[clamp(17px,1.6vw,20px)] leading-relaxed">
            Snap a photo or send a Hindi voice note. Nagrik AI sends it to the right city office and puts it on a public map. It only closes when a new photo proves the problem is gone, and you agree.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <Link href="/try" className="px-btn h-12 bg-[#8BCB4A] px-6 text-[17px]"><PixelIcon name="arrow" size={16} />Try it now</Link>
            <a href="#how" className="px-btn h-12 bg-white px-6 text-[17px]">How it works</a>
            <Link href="/map" className="px-btn h-12 bg-white px-6 text-[17px]"><PixelIcon name="pin" size={16} />Live map</Link>
            <AppInstall className="px-btn h-12 bg-[#D9F2C4] px-6 text-[17px]" label="Install the app" />
          </div>
          <div className="mx-auto mt-12 flex max-w-[760px] flex-wrap justify-center gap-x-6 gap-y-2">
            {["No app to download", "Speak in Hindi", "Works anywhere in India", "Fake fixes get caught"].map((t) => (
              <Bit key={t} className="flex items-center gap-2"><PixelIcon name="check" size={14} className="text-[#5E9A2A]" />{t}</Bit>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- How it works: four windows ---------- */}
      <section id="how" className={`${wrap} scroll-mt-20 py-16 md:py-24`}>
        <h2 className="font-pixel text-[clamp(32px,4.4vw,56px)] font-bold leading-none">How it works</h2>
        <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed">Four steps. You do the first one in about 20 seconds. Nagrik AI does the rest, and keeps everyone honest.</p>
        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} data-reveal style={{ ["--d" as string]: `${i * 80}ms` }}>
              <Win title={`step_${i + 1}.exe`} className="h-full" bodyClass="p-5">
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center border-2 border-[#12372A] bg-[#D9F2C4]"><PixelIcon name={s.icon} size={26} /></span>
                  <span className="font-pixel text-[40px] font-bold leading-none text-[#8BCB4A]">{i + 1}</span>
                </div>
                <h3 className="font-pixel mt-4 text-[24px] font-bold">{s.title}</h3>
                <p className="mt-2 text-[15.5px] leading-relaxed">{s.text}</p>
              </Win>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- See it work: the real flow as windows ---------- */}
      <section id="demo" className="relative scroll-mt-14 border-y-2 border-[#12372A] bg-[#8BCB4A]">
        <div className="dither-dark pointer-events-none absolute inset-0 opacity-[0.18]" aria-hidden />
        <div className={`${wrap} relative py-16 md:py-24`}>
          <h2 className="font-pixel text-[clamp(32px,4.4vw,56px)] font-bold leading-none">Follow one complaint</h2>
          <p className="mt-3 max-w-[60ch] text-[17px] leading-relaxed">A Hindi message about garbage near Rajwada, from the first message to a proven fix. This is exactly what the bot and the officer see.</p>

          <div className="mt-12 grid gap-8 lg:grid-cols-12">
            <div data-reveal className="lg:col-span-5">
              <Win title="whatsapp — Nagrik AI" bodyClass="space-y-3 bg-[#F4F6F1] p-4">
                <div className="ml-auto max-w-[85%] border-2 border-[#12372A] bg-[#D9F2C4] px-3 py-2 text-[15px]">Rajwada ke paas 3 din se kachra pada hai, badbu aa rahi hai</div>
                <div className="max-w-[90%] border-2 border-[#12372A] bg-white px-3 py-2 text-[15px] leading-relaxed">
                  I understood: <b>garbage has been lying near Rajwada for three days</b> and it smells. This looks like a <b>garbage pile</b>. Now tell me where it is.
                </div>
                <div className="ml-auto flex w-fit items-center gap-2 border-2 border-[#12372A] bg-[#D9F2C4] px-3 py-2 text-[15px]"><PixelIcon name="pin" size={16} />Rajwada, Indore</div>
                <Bit className="block pt-1 text-[#2E5A45]">It ignores selfies and &ldquo;hi&rdquo;, so officers only get real problems.</Bit>
              </Win>
            </div>

            <div data-reveal style={{ ["--d" as string]: "90ms" }} className="lg:col-span-7 lg:mt-16">
              <Win title="ticket — NGR-0021" bodyClass="p-5" right={<Bit className="border-2 border-[#12372A] bg-[#D9F2C4] px-2 py-0.5">OPEN</Bit>}>
                <div className="font-pixel text-[36px] font-bold leading-none">NGR-0021</div>
                <dl className="mt-4 grid gap-x-6 gap-y-3 text-[15px] sm:grid-cols-2">
                  <div className="sm:col-span-2"><dt className="font-bit text-[18px] text-[#55625A]">ROUTED TO</dt><dd>Indore Municipal Corporation · Health (Swachh Bharat Mission)</dd></div>
                  <div><dt className="font-bit text-[18px] text-[#55625A]">WARD</dt><dd>58, Emli Bazaar</dd></div>
                  <div><dt className="font-bit text-[18px] text-[#55625A]">FIX BY</dt><dd>Tomorrow, 3:15 pm (24 h)</dd></div>
                  <div><dt className="font-bit text-[18px] text-[#55625A]">IF LATE, GOES UP TO</dt><dd>IMC Commissioner</dd></div>
                  <div><dt className="font-bit text-[18px] text-[#55625A]">OUTSIDE INDORE</dt><dd>That city, town or village council</dd></div>
                </dl>
                <div className="px-btn mt-5 h-11 w-full bg-[#25d366] text-[15px] text-[#0b3d1f]"><WhatsAppIcon className="h-4 w-4" />Forward it to the office on WhatsApp</div>
              </Win>
            </div>

            <div data-reveal style={{ ["--d" as string]: "180ms" }} className="lg:col-span-8 lg:col-start-3">
              <Win title="fix_check.exe" bodyClass="grid gap-5 p-5 sm:grid-cols-[200px_1fr]">
                <div className="relative aspect-[4/5] overflow-hidden border-2 border-[#12372A] bg-[#E3E8DD] sm:aspect-auto">
                  <Image src={khan} alt="Before: rubbish in the Khan river, Indore" fill sizes="200px" className="object-cover grayscale" />
                  <Bit className="absolute bottom-0 left-0 bg-[#12372A] px-2 py-1 text-[#F4F6F1]">BEFORE · CITIZEN&apos;S PHOTO</Bit>
                </div>
                <div>
                  <h3 className="font-pixel text-[24px] font-bold">Is the &ldquo;fixed&rdquo; photo real?</h3>
                  <p className="mt-2 text-[15.5px] leading-relaxed">When the office says it&apos;s done, it uploads an after photo. Nagrik AI checks five things:</p>
                  <ul className="mt-3 grid gap-2.5 text-[15.5px]">
                    {[["Same place", "taken 12 m from the complaint"], ["Taken after", "newer than the complaint"], ["Problem gone", "AI compared before and after"], ["Never used before", "not copied from another complaint"], ["Real photo", "not AI-made or AI-edited"]].map(([a, b]) => (
                      <li key={a} className="flex items-center gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center border-2 border-[#12372A] bg-[#8BCB4A]"><PixelIcon name="check" size={14} /></span><span><b>{a}</b> · {b}</span></li>
                    ))}
                  </ul>
                  <p className="mt-4 text-[15.5px] leading-relaxed">Only when all five pass is the citizen asked <b>&ldquo;Is it really fixed?&rdquo;</b> If they say no, it reopens.</p>
                </div>
              </Win>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Try it: the three states ---------- */}
      <section className={`${wrap} py-16 md:py-24`}>
        <h2 className="font-pixel text-[clamp(32px,4.4vw,56px)] font-bold leading-none">You get the last word</h2>
        <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed">The office says it&apos;s fixed and its photo passed every check. Now you&apos;re the citizen: answer below and watch what happens.</p>
        <div data-reveal className="mt-10"><StatesDemo /></div>
      </section>

      {/* ---------- The problem ---------- */}
      <section className="border-y-2 border-[#12372A] bg-[#12372A] text-[#F4F6F1]">
        <div className={`${wrap} grid gap-10 py-16 md:py-24 lg:grid-cols-[1fr_1.15fr] lg:items-center`}>
          <div>
            <Bit className="text-[#8BCB4A]">THE PROBLEM</Bit>
            <div className="font-pixel mt-3 text-[clamp(64px,9vw,128px)] font-bold leading-none text-[#8BCB4A]">189/280</div>
            <h2 className="font-pixel mt-3 text-[clamp(26px,3vw,38px)] font-bold leading-tight">reviews we read gave Indore&apos;s app 1 or 2 stars</h2>
            <p className="mt-4 max-w-[48ch] text-[16.5px] leading-relaxed text-[#C9D6CC]">
              Indore already has an app, Indore 311, rated 3.4★ from 8,900 reviews. We read 280. People struggle to install it and log in, and 15 say a complaint was marked &ldquo;resolved&rdquo; when nothing was fixed. Nagrik AI answers both: nothing to install, and a fix that can&apos;t be faked.
            </p>
            <Link href="/research" className="px-btn mt-6 h-11 bg-[#8BCB4A] px-5 text-[15px] text-[#12372A]">See the research</Link>
          </div>
          <Win title="311_reviews.csv" bodyClass="p-5 text-[#12372A]">
            <ul className="grid gap-3" data-ui>
              {REVIEWS.map(([label, n]) => {
                const hot = label.startsWith("Marked");
                return (
                  <li key={label} className={hot ? "-mx-2 border-2 border-[#12372A] bg-[#D9F2C4] px-2 py-1.5" : ""}>
                    <div className="flex items-baseline justify-between gap-3"><span className={`text-[15px] ${hot ? "font-semibold" : ""}`}>{label}</span><span className="font-bit text-[20px]">{n}</span></div>
                    <div className="mt-1 h-3 border-2 border-[#12372A] bg-white"><div className={`h-full ${hot ? "bg-[#8BCB4A]" : "bg-[#12372A]"}`} style={{ width: `${(n / MAX) * 100}%` }} /></div>
                  </li>
                );
              })}
            </ul>
            <Bit className="mt-4 block text-[#55625A]">Source: Google Play, read 27 Nov 2026</Bit>
          </Win>
        </div>
      </section>

      {/* ---------- Live ---------- */}
      <section id="live" className={`${wrap} scroll-mt-20 py-16 md:py-24`}>
        <div className="grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:items-start">
          <div>
            <h2 className="font-pixel text-[clamp(32px,4.4vw,56px)] font-bold leading-none">Open right now</h2>
            <p className="mt-3 max-w-[40ch] text-[17px] leading-relaxed">Straight from the live database: what was reported, where, when, and whether it&apos;s fixed. Anyone can see this. While we test, most are complaints we filed ourselves. Tap one for details.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/map" className="px-btn h-11 bg-[#8BCB4A] px-5 text-[15px]"><PixelIcon name="pin" size={16} />Open the live map</Link>
            </div>
            <div className="mt-8 grid gap-2">
              {[["#E3E8DD", "Open"], ["#FBEFD5", "Fixed, waiting for the citizen’s yes"], ["#D9F2C4", "Fixed and confirmed"], ["#FBE3DF", "Overdue, or fake fix caught"], ["#d92d20", "Urgent: danger to people"]].map(([c, l]) => (
                <Bit key={l} className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-[#12372A]" style={{ background: c }} />{l}</Bit>
              ))}
            </div>
          </div>
          <div data-reveal className="min-w-0">
            <Win title="live_feed — India" bodyClass="p-0" right={<Bit className="flex items-center gap-1.5"><span className="blink h-2.5 w-2.5 bg-[#5E9A2A]" />LIVE</Bit>}>
              <LiveBoard />
            </Win>
          </div>
        </div>
      </section>

      {/* ---------- Results ---------- */}
      <section className="border-y-2 border-[#12372A] bg-[#E3E8DD]">
        <div className={`${wrap} py-16 md:py-24`}>
          <h2 className="font-pixel text-[clamp(32px,4.4vw,56px)] font-bold leading-none">Tested, honestly</h2>
          <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed">Our own tests so far, with exactly what each one proves. Tests by people outside the team are next.</p>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {RESULTS.map(([fig, what, note], i) => (
              <div key={fig} data-reveal style={{ ["--d" as string]: `${i * 80}ms` }}>
                <Win title={`result_${i + 1}`} className="h-full" bodyClass="p-5">
                  <div className="font-pixel text-[56px] font-bold leading-none">{fig}</div>
                  <div className="mt-2 text-[17px] font-semibold">{what}</div>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#3d4a43]">{note}</p>
                </Win>
              </div>
            ))}
          </div>
          <div className="mt-10">
            <Win title="privacy_and_safety.txt" bodyClass="grid gap-3 p-5 md:grid-cols-2">
              {SAFE.map(([icon, t]) => (
                <div key={t} className="flex items-start gap-3 text-[15.5px] leading-relaxed"><PixelIcon name={icon} size={20} className="mt-0.5 shrink-0" />{t}</div>
              ))}
              <p className="text-[14.5px] text-[#55625A] md:col-span-2">The AI only describes the problem. Fixed, checkable rules decide the ward, the office and the deadline, so the AI can&apos;t make them up.</p>
            </Win>
          </div>
        </div>
      </section>

      {/* ---------- Close ---------- */}
      <section className="relative overflow-hidden">
        <div className="dither dither-fade pointer-events-none absolute inset-0" aria-hidden />
        <div className={`${wrap} relative py-20 text-center md:py-28`}>
          <h2 className="font-pixel mx-auto max-w-[20ch] text-[clamp(32px,4.8vw,64px)] font-bold leading-[1.05] tracking-[-0.04em]">Seen a problem? Send it now.</h2>
          <p className="mx-auto mt-5 max-w-[48ch] text-[17px] leading-relaxed">Try it right here in your browser, no phone needed. It&apos;s the same bot as on WhatsApp and takes about 20 seconds.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/try" className="px-btn h-12 bg-[#8BCB4A] px-6 text-[17px]"><PixelIcon name="arrow" size={16} />Try it now</Link>
            <a href={waLink()} target="_blank" rel="noopener noreferrer" className="px-btn h-12 bg-[#25d366] px-6 text-[17px] text-[#0b3d1f]"><WhatsAppIcon className="h-4 w-4" />WhatsApp (pilot testers)</a>
            <AppInstall className="px-btn h-12 bg-white px-6 text-[17px]" label="Install the app" />
          </div>
          <Bit className="mt-5 block text-[#55625A]">{WA_DISPLAY} is a Meta test number: during the pilot it only replies to registered testers. Judges: use &ldquo;Try it now&rdquo;, the same bot.</Bit>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer className="border-t-2 border-[#12372A] bg-[#12372A] text-[#F4F6F1]">
        <div className={`${wrap} py-12`}>
          <div className="font-pixel text-[clamp(56px,13vw,180px)] font-bold leading-[0.85] text-[#8BCB4A]">NAGRIK AI</div>
          <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <Bit className="text-[#C9D6CC]">A prototype for BUILD 2036 (TiE Global Summit). Not an official IMC service.</Bit>
            <nav className="flex flex-wrap gap-5">
              {[["Try it", "/try"], ["Live map", "/map"], ["Research", "/research"], ["Officer view", "/officer"]].map(([l, h]) => (
                <Link key={l} href={h} className="font-bit text-[20px] hover:text-[#8BCB4A]">{l}</Link>
              ))}
            </nav>
          </div>
          <p className="mt-6 text-[12.5px] text-[#9fb3a7]">
            Photo: <a href="https://commons.wikimedia.org/w/index.php?curid=8741900" className="underline underline-offset-2">Polluted Khan River</a> by Abhishek Mishra, CC BY-SA 3.0, via Wikimedia Commons, in greyscale. Ward boundaries: OpenCity (CC0). Map data © OpenStreetMap contributors.
          </p>
        </div>
      </footer>
    </main>
  );
}
