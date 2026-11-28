import Link from "next/link";
import Image from "next/image";
import LiveBoard from "@/components/home/LiveBoard";
import Reveal from "@/components/home/Reveal";
import LitSentence from "@/components/home/LitSentence";
import ZoomShowcase from "@/components/home/ZoomShowcase";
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

// Widths follow how long each stage really takes (12% minimum): the wait is the fixing, not the filing.
const STAGES = [
  { time: "Under a minute", text: "First, you send a photo, a voice note or a message on WhatsApp.", grow: 12, cls: "bg-sand text-ink" },
  { time: "About 3 seconds", text: "Then the AI reads it and picks one of 12 problem types.", grow: 12, cls: "bg-[#c4c4c1] text-ink" },
  { time: "Instantly", text: "Next, plain code finds your ward on the 85-ward map and the department.", grow: 12, cls: "bg-forest-soft text-ivory" },
  { time: "Within 24 hours", text: "Last, the department fixes it. 24 hours is IMC's own 311 target.", grow: 64, cls: "bg-ink text-ivory" },
];

const DEPARTMENTS = ["Health and Swachh Bharat Mission", "Public Works", "Electricity & Mechanical", "Water Works & Drainage", "Zonal Office"];

const FACTS = [
  ["34/37", "clear photos sorted right", "Hyderabad and open-licence photos from Indian cities, labelled by us. An outside test is next."],
  ["Ward 58", "found from the pin", "Code checks the 85-ward map. The AI never guesses where."],
  ["112", "for emergencies", "A word check runs before any AI call, so a fire never waits for a ticket."],
  ["+1", "for repeat reports", "The same problem within 50 m becomes one ticket with more voices."],
  ["••61", "is all we keep", "Phone numbers are stored only as a one-way hash and encrypted, never shown."],
  ["1 or 2", "when it isn't sure", "The citizen confirms the problem type with one tap."],
] as const;

const CREDITS = [
  ["Rajwada, Indore", "Dusanesurbhi", "CC BY-SA 4.0", "https://commons.wikimedia.org/w/index.php?curid=55893354", "https://creativecommons.org/licenses/by-sa/4.0/"],
  ["Polluted Khan River", "Abhishek727 Abhishek Mishra", "CC BY-SA 3.0", "https://commons.wikimedia.org/w/index.php?curid=8741900", "https://creativecommons.org/licenses/by-sa/3.0/"],
  ["Krishnapura Chhatri on Khan Riverbank", "Abhishek727 Abhishek Mishra", "CC BY-SA 3.0", "https://commons.wikimedia.org/w/index.php?curid=8741920", "https://creativecommons.org/licenses/by-sa/3.0/"],
  ["Indore City Bus", "Abhishek727 Abhishek Mishra", "CC BY-SA 3.0", "https://commons.wikimedia.org/w/index.php?curid=8741963", "https://creativecommons.org/licenses/by-sa/3.0/"],
  ["M G Road from foot overbridge, Indore", "Prateek Karandikar", "CC BY-SA 4.0", "https://commons.wikimedia.org/w/index.php?curid=11921188", "https://creativecommons.org/licenses/by-sa/4.0/"],
];

const gutter = "px-4 md:px-8";

/** The headline: line one stands on the white field, line two on the black one, with the citizen's photo as a word. */
function Headline() {
  return (
    <h1 className="disp t-display absolute inset-0 grid grid-rows-2 text-center">
      <span className="self-end pb-[0.06em] text-ink">Send the{" "}
        <span className="relative inline-block h-[0.74em] w-[1.9em] translate-y-[0.02em] overflow-hidden bg-sand align-baseline">
          <Image src={khan} alt="photo (rubbish floating in the Khan river in Indore)" fill priority sizes="30vw" className="drift object-cover grayscale" />
        </span>
      </span>
      <span className="self-start pt-[0.1em] text-ivory">Get it fixed</span>
    </h1>
  );
}

export default function Home() {
  return (
    <main className="bg-ivory text-ink">
      <Reveal />

      {/* ---------- First screen: two fields, one headline across the seam ---------- */}
      <section className="relative h-[100svh] min-h-[620px] overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1/2 bg-ivory" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-ink" />

        <nav className={`relative z-10 flex items-center justify-between gap-4 ${gutter} pt-5`}>
          <Link href="/" className="disp text-[30px] leading-none hover:opacity-70">Nagrik AI</Link>
          <div className="flex items-center gap-6 md:gap-8">
            {NAV.map(([label, href]) => (
              <Link key={href} href={href} className={`t-body font-semibold underline-offset-4 hover:underline ${href === "/map" ? "" : "hidden lg:inline"}`}>{label}</Link>
            ))}
            <Link href="/try" className="press bg-ink px-4 py-2.5 t-body font-semibold text-ivory hover:bg-forest-soft">Try the bot</Link>
          </div>
        </nav>

        <Headline />

        <p className="absolute inset-x-0 bottom-14 mx-auto max-w-[44ch] px-4 text-center t-lead leading-snug text-ivory">
          Send a photo or a Hindi voice note on WhatsApp. It reaches the right Indore office, and stays open until the fix is proven.
        </p>
      </section>

      {/* ---------- The live thing: today's real complaints, on the black field ---------- */}
      <section id="board" className={`scroll-mt-0 bg-ink pb-24 pt-[12svh] ${gutter} text-ivory`}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h2 data-reveal className="disp t-head">Open in Indore now</h2>
          <Link data-reveal href="/map" className="t-body font-semibold underline underline-offset-4 hover:opacity-70" style={{ ["--d" as string]: "80ms" }}>See every complaint on the map</Link>
        </div>
        <div data-reveal className="mt-10" style={{ ["--d" as string]: "160ms" }}><LiveBoard /></div>
        <p className="mt-4 t-small text-ivory/70">Live from the complaint database. Tap a row to open it.</p>
      </section>

      {/* ---------- How it works: the stage bar ---------- */}
      <section id="how" className={`scroll-mt-0 bg-ivory pb-[160px] pt-[160px] ${gutter}`}>
        <h2 data-reveal className="disp t-head">Seconds to file it</h2>
        <ol data-ui className="mt-16 flex flex-col gap-1.5 md:h-[22vh] md:min-h-[150px] md:flex-row">
          {STAGES.map((s, i) => (
            <li key={s.time} data-reveal style={{ flexGrow: s.grow, flexBasis: 0, ["--d" as string]: `${i * 80}ms` }} className="flex min-h-[72px] flex-col md:min-w-0">
              <div className={`${s.cls} h-full p-5`}>
                <span className="t-lead block font-semibold leading-tight">{s.time}</span>
              </div>
              <p className="t-body mt-3 max-w-[24ch] leading-snug">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- The fix check: one frame, three distances ---------- */}
      <ZoomShowcase
        src={khan}
        alt="Rubbish floating in the Khan river below old chhatris in Indore"
        first="Nobody closes it"
        second="until it's fixed"
        stages={[
          { scale: 1, origin: "50% 50%", caption: "Every complaint starts with the citizen's own photo of the problem." },
          { scale: 1.8, origin: "30% 70%", caption: "The officer's after photo must be taken within 50 m of this spot, and after the complaint was filed." },
          { scale: 3.2, origin: "62% 78%", caption: "Then the AI compares before and after, and the citizen answers yes or no. Only then does it close." },
        ]}
      />

      {/* ---------- Where it goes: the departments as one sentence ---------- */}
      <section id="where" className={`scroll-mt-0 bg-sand-light py-[160px] ${gutter}`}>
        <div className="grid gap-10 md:grid-cols-12 md:items-start">
          <h2 data-reveal className="disp t-head md:col-span-5">Where it goes</h2>
          <div data-reveal className="md:col-span-7" style={{ ["--d" as string]: "80ms" }}>
            <LitSentence lead="Sent straight to IMC's own" names={DEPARTMENTS} tail=" departments, or to 112 when someone is in danger." />
          </div>
        </div>
        <div className="mt-24 grid grid-cols-2 gap-1.5 md:grid-cols-3">
          {[[rajwada, "The carved facade of Rajwada palace in Indore", "object-[50%_35%]"], [mgRoad, "MG Road in Indore at night under a line of streetlights", ""], [bus, "An Indore city bus passing the Krishnapura chhatris", ""]].map(([src, alt, pos], i) => (
            <div key={i} data-reveal style={{ ["--d" as string]: `${i * 90}ms` }} className={`relative aspect-[4/5] overflow-hidden bg-sand ${i === 2 ? "col-span-2 aspect-[16/9] md:col-span-1 md:aspect-[4/5]" : ""}`}>
              <Image src={src as typeof rajwada} alt={alt as string} fill sizes="(min-width: 768px) 33vw, 50vw" className={`object-cover grayscale transition duration-700 hover:scale-[1.03] ${pos}`} />
            </div>
          ))}
        </div>
      </section>

      {/* ---------- The AI looks, code decides: figures with their proof ---------- */}
      <section className={`bg-ivory py-[160px] ${gutter}`}>
        <div className="grid gap-16">
          <h2 data-reveal className="disp t-head">The AI looks. Code decides.</h2>
          <dl className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {FACTS.map(([fig, what, why], i) => (
              <div key={fig} data-reveal style={{ ["--d" as string]: `${(i % 2) * 80}ms` }}>
                <dt>
                  <span className={`disp block text-[clamp(56px,6vw,96px)] ${fig === "112" ? "text-alert" : ""}`}>{fig}</span>
                  <span className="t-lead mt-2 block font-semibold leading-tight">{what}</span>
                </dt>
                <dd className="t-body mt-2 leading-snug text-muted">{why}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Close: the idea again, inverted ---------- */}
      <section className={`relative flex min-h-[90svh] flex-col justify-between bg-ink pb-10 pt-[12svh] text-ivory ${gutter}`}>
        <div className="relative">
          <h2 data-reveal className="disp t-display">Seen it?<br />Send it.</h2>
          <div className="absolute right-0 top-0 hidden h-[clamp(180px,24vw,360px)] w-[clamp(140px,18vw,270px)] overflow-hidden md:block">
            <Image src={chhatri} alt="Krishnapura chhatris on the Khan riverbank, Indore" fill sizes="20vw" className="drift object-cover grayscale" />
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <p data-reveal className="max-w-[40ch] t-lead leading-snug">Open the chat, send a photo or a voice note, drop a pin anywhere in Indore. About twenty seconds, then watch it land on the map.</p>
          <Link href="/try" className="press flex h-14 items-center justify-center bg-ivory px-8 t-body font-semibold text-ink hover:bg-sand">Open the chat</Link>
        </div>
      </section>

      {/* ---------- Footer: the way in is the headline ---------- */}
      <footer className={`flex min-h-[90svh] flex-col bg-sand ${gutter} pb-6 pt-10`}>
        <div className="flex flex-wrap items-start justify-between gap-6 t-small">
          <div className="grid gap-1 md:grid-cols-3 md:gap-10">
            <span className="disp text-[22px]">Nagrik AI</span>
            <span className="max-w-[34ch]">A prototype for BUILD 2036 (TiE Global Summit). Not an official Indore Municipal Corporation service.</span>
            <span className="max-w-[30ch]">Answers in Hindi, Hinglish and English, any time of day.</span>
          </div>
          <a href="#" className="font-semibold underline underline-offset-4">Back to top</a>
        </div>
        <div className="mt-auto pt-24">
          <p className="t-body mb-3">WhatsApp the bot (test number)</p>
          <a href="https://wa.me/15551740332" className="disp block text-[clamp(64px,11vw,190px)] leading-[0.85] hover:opacity-70">+1 555 174 0332</a>
        </div>
        <div className="mt-12 grid gap-4 t-small md:grid-cols-3 md:items-end">
          <div className="flex flex-wrap gap-x-5 gap-y-1 font-semibold">
            <Link href="/try" className="hover:underline">Try the bot</Link>
            <Link href="/map" className="hover:underline">Live map</Link>
            <a href="https://bharatlas.com/view/wards_indore" className="hover:underline">The 85-ward map</a>
          </div>
          <p className="leading-relaxed">
            Pictures:{" "}
            {CREDITS.map(([t, by, lic, page, licUrl], i) => (
              <span key={t}><a href={page} className="underline underline-offset-2">“{t}”</a> by {by}, <a href={licUrl} className="underline underline-offset-2">{lic}</a>{i < CREDITS.length - 1 ? "; " : ", via Wikimedia Commons, in greyscale. "}</span>
            ))}
            Wards: OpenCity (CC0). Map © OpenStreetMap contributors.
          </p>
          <span className="md:text-right">Indore · 2026</span>
        </div>
      </footer>
    </main>
  );
}
