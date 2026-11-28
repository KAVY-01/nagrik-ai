import Link from "next/link";
import Image from "next/image";
import LiveBoard from "@/components/home/LiveBoard";
import Reveal from "@/components/home/Reveal";
import rajwada from "../../public/img/rajwada-indore-2.jpg";
import khan from "../../public/img/polluted-khan-river.jpg";
import chhatri from "../../public/img/krishnapura-chhatri-on-khan-riverbank.jpg";
import bus from "../../public/img/indore-city-bus.jpg";
import mgRoad from "../../public/img/m-g-road-from-foot-overbridge-in.jpg";

const NAV = [
  ["Live board", "#board"],
  ["How it works", "#how"],
  ["Where it goes", "#where"],
  ["Map", "/map"],
] as const;

// Widths follow how long each stage really takes (12% minimum), so the wait is visibly the fixing, not the filing.
const STAGES = [
  { time: "Under a minute", text: "First, you send a photo, a voice note or a message on WhatsApp.", grow: 12, cls: "bg-sand text-forest-deep" },
  { time: "About 3 seconds", text: "Then the AI reads it and picks one of 12 problem types.", grow: 12, cls: "bg-ivory text-forest-deep" },
  { time: "Instantly", text: "Next, plain code finds your ward on the 85-ward map and the department.", grow: 12, cls: "bg-forest-soft text-sand-light" },
  { time: "Within 24 hours", text: "Last, the department fixes it. 24 hours is IMC's own 311 target.", grow: 64, cls: "bg-forest text-sand-light" },
];

const DEPARTMENTS = [
  ["Health and Swachh Bharat Mission", "Garbage, overflowing bins, missed garbage vans, dead animals, public toilets"],
  ["PWD", "Potholes and broken roads"],
  ["Electricity & Mechanical", "Streetlights that are out"],
  ["Water Works & Drainage", "Blocked drains, open manholes, leaking or missing water"],
  ["Zonal Office", "Fallen trees, exposed wires and other hazards, across IMC's 22 zones"],
  ["112", "Fires, accidents and anyone in danger get “call 112 now”, not a ticket"],
];

const CREDITS = [
  ["Rajwada, Indore", "Dusanesurbhi", "CC BY-SA 4.0", "https://commons.wikimedia.org/w/index.php?curid=55893354", "https://creativecommons.org/licenses/by-sa/4.0/"],
  ["Polluted Khan River", "Abhishek727 Abhishek Mishra", "CC BY-SA 3.0", "https://commons.wikimedia.org/w/index.php?curid=8741900", "https://creativecommons.org/licenses/by-sa/3.0/"],
  ["Krishnapura Chhatri on Khan Riverbank", "Abhishek727 Abhishek Mishra", "CC BY-SA 3.0", "https://commons.wikimedia.org/w/index.php?curid=8741920", "https://creativecommons.org/licenses/by-sa/3.0/"],
  ["Indore City Bus", "Abhishek727 Abhishek Mishra", "CC BY-SA 3.0", "https://commons.wikimedia.org/w/index.php?curid=8741963", "https://creativecommons.org/licenses/by-sa/3.0/"],
  ["M G Road from foot overbridge, Indore", "Prateek Karandikar", "CC BY-SA 4.0", "https://commons.wikimedia.org/w/index.php?curid=11921188", "https://creativecommons.org/licenses/by-sa/4.0/"],
];

const tile = "relative overflow-hidden";
const pad = "p-5 lg:p-6";

export default function Home() {
  return (
    <main className="bg-sand-light px-2 pb-2 text-ink lg:px-2.5">
      <Reveal />

      {/* ---------- First screen: the board ---------- */}
      <section className="flex flex-col gap-2 pt-2 md:h-[100svh] md:min-h-[640px]">
        {/* Top row of tiles */}
        <nav className="grid h-14 shrink-0 grid-cols-[56px_1fr_auto] gap-2 lg:h-[60px] lg:grid-cols-12">
          <Link href="/" aria-label="Nagrik AI home" className="press grid place-items-center bg-forest t-lead font-display text-sand lg:col-span-1">न</Link>
          <Link href="/map" className="press flex items-center bg-sand px-5 t-body font-semibold text-forest-deep md:hidden">Map</Link>
          <div className="hidden items-center gap-7 bg-sand px-6 t-body font-semibold text-forest-deep md:flex lg:col-span-9 lg:pl-[calc(50%-110px)]">
            {NAV.map(([label, href]) => (
              <Link key={href} href={href} className="shrink-0 underline-offset-4 transition hover:underline">{label}</Link>
            ))}
          </div>
          <Link href="/try" className="press flex items-center justify-center bg-forest px-5 t-body font-semibold text-sand-light hover:bg-forest-soft lg:col-span-2">
            Try the bot
          </Link>
        </nav>

        {/* Two-by-two */}
        <div className="grid flex-1 grid-cols-2 gap-2 md:grid-cols-2 md:grid-rows-2">
          <div className={`${tile} col-span-2 flex h-[30svh] min-h-[180px] items-end bg-ivory ${pad} md:col-span-1 md:h-auto`}>
            <h1 className="t-display font-display leading-[0.82] tracking-[-0.05em] text-forest">nagrik</h1>
          </div>
          <div className={`${tile} shutter col-span-2 aspect-[4/3] md:col-span-1 md:aspect-auto`}>
            <Image src={rajwada} alt="The carved seven-storey facade of Rajwada palace in Indore" fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover object-[50%_35%] grayscale" />
          </div>
          <div className={`${tile} order-last col-span-2 aspect-[4/3] md:order-none md:col-span-1 md:aspect-auto`}>
            <Image src={khan} alt="Rubbish floating in the Khan river below old chhatris in Indore" fill sizes="(min-width: 768px) 50vw, 100vw" className="drift object-cover grayscale" />
          </div>
          <div className="col-span-2 grid grid-cols-2 gap-2 md:col-span-1">
            <p className={`${tile} min-h-[46vw] bg-forest ${pad} t-lead leading-snug text-sand-light md:min-h-0`}>
              Send a photo or a voice note on WhatsApp. It reaches the right Indore office in seconds.
            </p>
            <div className={`${tile} flex min-h-[46vw] flex-col justify-between gap-6 bg-marigold ${pad} md:min-h-0`}>
              <p className="t-lead leading-snug text-forest-deep">Hindi, Hinglish or English. Free, with no app, no form and no login.</p>
              <Link href="/try" className="press t-body w-fit font-semibold text-forest-deep underline decoration-2 underline-offset-[6px] hover:decoration-forest">Try the bot →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Live board ---------- */}
      <section id="board" className="mt-2 scroll-mt-2">
        <h2 className="sr-only">Live complaints</h2>
        <div data-reveal><LiveBoard /></div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 bg-sand px-5 py-4 t-body text-forest-deep lg:px-6">
          <span>Live from the complaint database. Tap a row to open it.</span>
          <Link href="/map" className="font-semibold underline underline-offset-4">See every complaint on the map</Link>
        </div>
      </section>

      {/* ---------- How it works: the stage bar ---------- */}
      <section id="how" className="scroll-mt-2 bg-ivory px-5 pb-16 pt-24 lg:px-6 lg:pb-24 lg:pt-40">
        <h2 data-reveal className="t-head font-display leading-[0.92] tracking-[-0.04em] text-forest">
          Seconds to file it
        </h2>
        <ol data-ui className="mt-16 flex flex-col gap-1.5 md:h-[22vh] md:min-h-[150px] md:flex-row">
          {STAGES.map((s, i) => (
            <li key={s.time} data-reveal style={{ flexGrow: s.grow, flexBasis: 0, ["--d" as string]: `${i * 80}ms` }}
              className="flex min-h-[72px] flex-col md:min-w-0">
              <div className={`${s.cls} h-full p-5`}>
                <span className="t-lead block font-semibold leading-tight">{s.time}</span>
              </div>
              <p className="t-body mt-3 max-w-[24ch] leading-snug text-ink">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Where it goes ---------- */}
      <section id="where" className="mt-2 scroll-mt-2">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <div data-reveal className={`col-span-2 flex min-h-[140px] items-start bg-marigold ${pad} md:min-h-[220px]`}>
            <h2 className="t-head font-display leading-[0.92] tracking-[-0.04em] text-forest-deep">Where it goes</h2>
          </div>
          <dl className="col-span-2 space-y-6 bg-ivory p-5 md:hidden">
            {DEPARTMENTS.map(([name, what]) => (
              <div key={name}><dt className="t-lead font-display tracking-[-0.02em] text-forest">{name}</dt><dd className="t-body mt-1 text-ink">{what}</dd></div>
            ))}
          </dl>
          {DEPARTMENTS.map(([name, what], i) => (
            <div key={name} data-reveal style={{ ["--d" as string]: `${(i % 4) * 70}ms` }}
              className={`hidden min-h-[220px] flex-col ${i % 3 === 1 ? "bg-sand" : "bg-ivory"} ${pad} md:flex`}>
              <h3 className="t-lead font-display leading-[0.98] tracking-[-0.02em] text-forest">{name}</h3>
              <p className="t-body mt-3 leading-snug text-ink">{what}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Close-ups: the AI looks, code decides ---------- */}
      <section className="mt-2 grid auto-rows-[32vw] grid-cols-2 gap-2 md:auto-rows-[132px] md:grid-cols-6 lg:grid-cols-12 lg:auto-rows-[136px]">
        <div data-reveal className={`col-span-2 row-span-2 bg-forest ${pad} md:col-span-6 lg:col-span-6`}>
          <h2 className="t-head font-display leading-[0.92] tracking-[-0.04em] text-sand-light">The AI looks. Code decides.</h2>
        </div>

        <CloseUp span="col-span-1 row-span-2 md:col-span-3 lg:col-span-3 lg:row-span-4" tone="bg-sand" name="Hears Hindi and Hinglish" line="Voice notes are written out, then sorted.">
          <div data-ui className="t-head absolute -right-[0.6em] top-[0.5em]">
            <div className="flex w-[9em] items-center gap-[0.4em] rounded-full bg-forest px-[0.6em] py-[0.45em] text-sand-light">
              <span className="text-[0.8em]">▶</span>
              <span className="flex flex-1 items-center gap-[0.12em]">
                {[3, 7, 5, 9, 4, 8, 6, 3, 7, 5].map((h, i) => <span key={i} className="w-[0.14em] rounded-full bg-sand-light/80" style={{ height: `${h * 0.08}em` }} />)}
              </span>
              <span className="text-[0.55em] tabular-nums">0:07</span>
            </div>
          </div>
        </CloseUp>

        <CloseUp span="col-span-1 row-span-2 md:col-span-3 lg:col-span-3 lg:row-span-4" tone="bg-ivory" name="Honest about accuracy" line="16 of 17 clear photos right; 24 of 35 overall (27 Nov test).">
          <div data-ui className="t-display absolute -left-[0.06em] top-[0.04em] font-display leading-none tracking-[-0.06em] text-forest">16<span className="text-marigold-deep">/</span>17</div>
        </CloseUp>

        <CloseUp span="col-span-2 row-span-2 md:col-span-6 lg:col-span-6" tone="bg-sand" name="Finds the ward from the pin" line="Code checks the 85-ward map. The AI never guesses where.">
          <div data-ui className="t-head absolute left-5 top-5 whitespace-nowrap md:left-6 md:top-6">
            <span className="inline-flex items-center gap-[0.35em] bg-forest px-[0.6em] py-[0.35em] font-semibold text-sand-light">
              <span className="h-[0.45em] w-[0.45em] rounded-full bg-marigold" />Ward 58
            </span>
          </div>
        </CloseUp>

        <CloseUp span="col-span-2 row-span-3 md:col-span-6 md:row-span-3 lg:col-span-6 lg:row-span-4" tone="bg-alert" dark name="Sends emergencies to 112" line="A word check runs before any AI call, so a fire never waits.">
          <div data-ui className="t-display absolute left-5 top-4 font-display leading-[0.85] tracking-[-0.05em] text-ivory md:left-6 md:top-5">112</div>
        </CloseUp>

        <CloseUp span="col-span-1 row-span-2 md:col-span-3 lg:col-span-3" tone="bg-ivory" name="Merges repeat reports" line="Same problem within 50 m becomes one ticket with more votes.">
          <div data-ui className="t-head absolute left-5 top-5 whitespace-nowrap md:left-6 md:top-6">
            <span className="bg-marigold px-[0.4em] py-[0.15em] font-display text-forest-deep">+1</span>
          </div>
        </CloseUp>

        <CloseUp span="col-span-1 row-span-2 md:col-span-3 lg:col-span-3" tone="bg-forest-soft" dark name="Keeps numbers private" line="Phone numbers are stored only as a one-way hash, never in full.">
          <div data-ui className="t-head absolute left-5 top-5 whitespace-nowrap font-display tabular-nums text-sand-light md:left-6 md:top-6">••61</div>
        </CloseUp>

        <CloseUp span="col-span-2 row-span-2 md:col-span-6 lg:col-span-6" tone="bg-sand" name="Asks when it isn't sure" line="The citizen confirms the problem type with one tap.">
          <div data-ui className="t-head absolute left-5 top-5 flex gap-[0.25em] whitespace-nowrap md:left-6 md:top-6">
            <span className="bg-forest px-[0.45em] py-[0.15em] font-display text-sand-light">1 Yes</span>
            <span className="bg-ivory px-[0.45em] py-[0.15em] font-display text-forest">2 No</span>
          </div>
        </CloseUp>
      </section>

      {/* ---------- The action row ---------- */}
      <section className="-mx-2 mt-2 grid grid-cols-2 gap-2 lg:-mx-2.5 lg:grid-cols-12">
        <div data-reveal className="col-span-2 flex min-h-[300px] flex-col justify-center bg-marigold px-6 py-10 lg:order-2 lg:col-span-8 lg:min-h-[360px] lg:px-10">
          <h2 className="t-head font-display leading-[0.92] tracking-[-0.04em] text-forest-deep">Report something today</h2>
          <p className="t-body mt-5 max-w-xl leading-relaxed text-forest-deep">
            Open the chat, send a photo or a voice note, and drop a pin anywhere in Indore. It takes about twenty seconds, and you can watch it land on the live map.
          </p>
          <Link href="/try" className="press mt-8 inline-flex h-13 w-fit items-center bg-forest px-7 t-body font-semibold text-sand-light hover:bg-forest-soft">
            Open the chat
          </Link>
        </div>
        <div className="relative h-[120px] overflow-hidden lg:order-1 lg:col-span-2 lg:h-auto">
          <Image src={chhatri} alt="Krishnapura chhatris on the Khan riverbank, Indore" fill sizes="(min-width: 1024px) 17vw, 50vw" className="object-cover grayscale" />
        </div>
        <div className="h-[120px] bg-forest lg:order-3 lg:col-span-2 lg:h-auto" />
      </section>

      {/* ---------- City strip ---------- */}
      <section className="mt-2 grid grid-cols-2 gap-2">
        <div className="relative aspect-[4/3] overflow-hidden md:aspect-[16/9]">
          <Image src={mgRoad} alt="MG Road in Indore at night under a line of streetlights" fill sizes="50vw" className="object-cover grayscale" />
        </div>
        <div className="relative aspect-[4/3] overflow-hidden md:aspect-[16/9]">
          <Image src={bus} alt="An Indore city bus passing the Krishnapura chhatris" fill sizes="50vw" className="object-cover grayscale" />
        </div>
      </section>

      {/* ---------- Footer: the mark, built large ---------- */}
      <footer className="mt-2 bg-forest px-5 pb-6 pt-8 text-sand-light lg:px-6">
        <div aria-hidden className="flex h-[22svh] items-end gap-1 md:h-[34svh]">
          {[["n", "bg-sand", 92], ["a", "bg-marigold", 70], ["g", "bg-ivory", 100], ["r", "bg-sand", 64], ["i", "bg-forest-soft", 84], ["k", "bg-ivory", 76]].map(([l, c, h]) => (
            <span key={l as string} className={`${c} flex flex-1 items-end justify-center overflow-hidden font-display leading-[0.7] text-forest`} style={{ height: `${h}%`, fontSize: "min(17vw, 34svh)" }}>{l}</span>
          ))}
        </div>
        <div className="mt-14 grid gap-8 t-body md:grid-cols-12">
          <ul className="space-y-2 md:col-span-2">
            <li><Link href="/try" className="hover:underline">Try the bot</Link></li>
            <li><Link href="/map" className="hover:underline">Live map</Link></li>
            <li><a href="#how" className="hover:underline">How it works</a></li>
          </ul>
          <ul className="space-y-2 md:col-span-2">
            <li><a href="#board" className="hover:underline">Live board</a></li>
            <li><a href="#where" className="hover:underline">Departments</a></li>
            <li><a href="https://bharatlas.com/view/wards_indore" className="hover:underline">The 85-ward map</a></li>
          </ul>
          <p className="leading-relaxed text-sand-light md:col-span-4">
            A prototype built for BUILD 2036 (TiE Global Summit). Not an official Indore Municipal Corporation service. Ward boundaries by OpenCity (CC0); map data © OpenStreetMap contributors.
          </p>
          <p className="t-small leading-relaxed text-sand-light md:col-span-4">
            Pictures:{" "}
            {CREDITS.map(([t, by, lic, page, licUrl], i) => (
              <span key={t}>
                <a href={page} className="underline underline-offset-2">“{t}”</a> by {by}, <a href={licUrl} className="underline underline-offset-2">{lic}</a>{i < CREDITS.length - 1 ? "; " : ", via Wikimedia Commons, shown in greyscale."}
              </span>
            ))}
          </p>
        </div>
        <div className="mt-10 flex items-center justify-between gap-4">
          <span className="t-small text-sand">© 2026 Nagrik AI</span>
          <Link href="/try" className="press bg-marigold px-4 py-2 t-small font-semibold text-forest-deep">Try the bot</Link>
        </div>
      </footer>
    </main>
  );
}

function CloseUp({ span, tone, dark, name, line, children }: { span: string; tone: string; dark?: boolean; name: string; line: string; children: React.ReactNode }) {
  return (
    <div data-reveal className={`relative overflow-hidden ${span} ${tone}`}>
      {children}
      <div className={`absolute bottom-0 left-0 max-w-[90%] p-4 md:p-5 ${dark ? "text-ivory" : "text-forest-deep"}`}>
        <h3 className="t-body font-semibold leading-tight">{name}</h3>
        <p className="t-small mt-1 leading-snug">{line}</p>
      </div>
    </div>
  );
}
