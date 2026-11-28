import Link from "next/link";
import WhatsAppIcon from "@/components/WhatsAppIcon";
import { waLink } from "@/lib/whatsapp";

const I = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);

/** Phone-only bottom tab bar, like a native app: Home · Report · Map · WhatsApp. */
export default function AppTabBar({ active }: { active: "home" | "report" | "map" }) {
  const tab = (on: boolean) => `flex flex-1 flex-col items-center gap-1 pt-2 text-[11.5px] font-medium transition active:scale-95 ${on ? "text-[#ff4a1f]" : "text-[#c4c6ca]"}`;
  return (
    <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#2b2d31] bg-[#18191b]/95 pb-[max(env(safe-area-inset-bottom),8px)] backdrop-blur-md lg:hidden">
      <div className="mx-auto flex max-w-[520px] items-stretch">
        <Link href="/" className={tab(active === "home")}><I d="M3 11 12 4l9 7M5 10v10h14V10" />Home</Link>
        <Link href="/try" className={tab(active === "report")}>
          <span className="-mt-5 grid h-12 w-12 place-items-center rounded-full bg-[#ff4a1f] text-[#18191b] shadow-[0_6px_20px_-4px_rgba(255,74,31,0.6)]">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          </span>
          Report
        </Link>
        <Link href="/map" className={tab(active === "map")}><I d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2ZM9 4v14M15 6v14" />Map</Link>
        <a href={waLink()} target="_blank" rel="noopener noreferrer" className={tab(false)}><WhatsAppIcon className="h-[22px] w-[22px] text-[#25d366]" />WhatsApp</a>
      </div>
    </nav>
  );
}
