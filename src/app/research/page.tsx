import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Research · Nagrik AI",
  description: "How Indore reports civic problems today, what people say about it, and the sources behind every number on Nagrik AI.",
};

const CHANNELS = [
  ["Indore 311 app", "IMC's official app. Needs registration. Published 24-hour target; officers upload a “resolved” photo.", "Smart City Indore", "https://www.smartcityindore.org/311-app/"],
  ["Indore 311 ratings", "3.4★ from 8.9K reviews, 10 lakh+ downloads (Google Play, read 27 Nov 2026).", "Google Play", "https://play.google.com/store/apps/details?id=com.everythingcivic.indore&hl=en_IN"],
  ["IMC WhatsApp chatbot", "Announced Aug 2025: photo, location and AI category. No voice input or fix target mentioned. We couldn't confirm it's live.", "Patrika, 8 Aug 2025", "https://www.patrika.com/indore-news/municipal-corporation-new-chatbot-system-for-complaint-19847288"],
  ["Phone lines", "IMC call centre 0731-4071717, dead animals 0731-2535555, CM Helpline 181.", "IMC contact page", "https://imcindore.mp.gov.in/contact"],
];

const REVIEWS = [
  ["App bugs, crashes, blank pages", 81, "No app: it runs inside WhatsApp"],
  ["Login, OTP or registration problems", 62, "No login: your WhatsApp number is enough"],
  ["Slow resolution", 28, "IMC's 24-hour target shown publicly, overdue in red"],
  ["Complaint ignored", 26, "Every open complaint is on a public live map"],
  ["Photo upload problems", 17, "Photo, voice note or text all work"],
  ["Marked resolved without fixing", 15, "Automatic fix check, and the citizen decides"],
  ["Wrong category or location", 13, "AI picks the category; the ward comes from the pin"],
] as const;

export default function Research() {
  const max = Math.max(...REVIEWS.map((r) => r[1]));
  return (
    <main className="min-h-dvh bg-ivory text-[#14213d]">
      <nav className="mx-auto flex h-16 max-w-[900px] items-center justify-between px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2 text-[17px] font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#14213d] text-[14px] text-white">न</span>
          Nagrik AI
        </Link>
        <Link href="/try" className="rounded-full bg-[#14213d] px-4 py-2 text-[15px] font-medium text-white transition hover:bg-[#23355e]">Try it</Link>
      </nav>

      <article className="mx-auto max-w-[900px] px-4 pb-24 pt-10 md:px-6">
        <h1 className="text-[clamp(32px,5vw,48px)] font-semibold leading-tight tracking-[-0.03em]">How Indore reports civic problems today</h1>
        <p className="mt-4 max-w-[640px] text-[17px] leading-relaxed text-[#5f6678]">Research done 27–28 Nov 2026. Every claim links to a source you can open.</p>

        <h2 className="mt-14 text-[24px] font-semibold tracking-[-0.02em]">What exists now</h2>
        <div className="mt-5 grid gap-3">
          {CHANNELS.map(([name, what, src, href]) => (
            <div key={name} className="rounded-2xl bg-[#f3efe6] p-5">
              <div className="text-[16px] font-semibold">{name}</div>
              <p className="mt-1 text-[15.5px] leading-relaxed">{what}</p>
              <a href={href} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-[13.5px] text-[#5f6678] underline underline-offset-4 hover:text-[#14213d]">Source: {src}</a>
            </div>
          ))}
        </div>

        <h2 className="mt-14 text-[24px] font-semibold tracking-[-0.02em]">What 311 users complain about</h2>
        <p className="mt-2 text-[15.5px] leading-relaxed text-[#5f6678]">
          We read the first 280 Google Play reviews (&ldquo;most relevant&rdquo; order) on 27 Nov 2026. 189 were 1 or 2 stars. Groups are by keyword, so a review can count in several.
        </p>
        <div className="mt-6 grid gap-4">
          {REVIEWS.map(([what, n, answer]) => (
            <div key={what}>
              <div className="flex items-baseline justify-between gap-4 text-[15.5px]">
                <span className="font-medium">{what}</span>
                <span className="tabular-nums text-[#5f6678]">{n} reviews</span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#efe9dc]">
                <div className={`h-full rounded-full ${what.startsWith("Marked") ? "bg-[#b42318]" : "bg-[#14213d]"}`} style={{ width: `${(n / max) * 100}%` }} />
              </div>
              <p className="mt-1 text-[14px] text-[#5f6678]">Our answer: {answer}</p>
            </div>
          ))}
        </div>
        <blockquote className="mt-8 rounded-2xl border border-[#e6dfcf] p-5 text-[16px] leading-relaxed">
          &ldquo;none of them are resolved just they moved complaint from pending to done&rdquo;
          <span className="mt-2 block text-[13.5px] text-[#5f6678]">1★ Google Play review, 29 Jul 2026</span>
        </blockquote>

        <h2 className="mt-14 text-[24px] font-semibold tracking-[-0.02em]">IMC&apos;s structure</h2>
        <ul className="mt-4 grid gap-2 text-[15.5px] leading-relaxed">
          <li>85 wards and 22 zones. <a className="text-[#5f6678] underline underline-offset-4" href="https://imcindore.mp.gov.in/contact#hodTab" target="_blank" rel="noopener noreferrer">IMC department heads</a></li>
          <li>Complaints are routed using IMC&apos;s own department names: Health and Swachh Bharat Mission, PWD, Electricity &amp; Mechanical, Water Works &amp; Drainage, Zonal Office.</li>
          <li>Ward boundaries: OpenCity, CC0. <a className="text-[#5f6678] underline underline-offset-4" href="https://bharatlas.com/view/wards_indore" target="_blank" rel="noopener noreferrer">Ward map</a></li>
        </ul>

        <h2 className="mt-14 text-[24px] font-semibold tracking-[-0.02em]">What we couldn&apos;t find</h2>
        <ul className="mt-4 grid gap-2 text-[15.5px] leading-relaxed text-[#5f6678]">
          <li>311&apos;s internal resolution data, and whether the IMC WhatsApp chatbot is live.</li>
          <li>An official list of which ward belongs to which of the 22 zones, so we don&apos;t show zones.</li>
          <li>Our review groups cover 280 of 8,900 reviews.</li>
        </ul>
      </article>
    </main>
  );
}
