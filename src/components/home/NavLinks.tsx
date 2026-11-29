"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Item = readonly [label: string, href: string];
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // ease-in-out cubic

/** Eased glide to a section, below the sticky header. Runs only on click. */
function glide(e: React.MouseEvent<HTMLAnchorElement>, hash: string, setActive: (h: string) => void) {
  const el = document.getElementById(hash.slice(1));
  if (!el) return;
  e.preventDefault();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const header = (document.querySelector("header") as HTMLElement | null)?.offsetHeight ?? 64;
  const to = el.getBoundingClientRect().top + window.scrollY - header - 12;
  history.replaceState(null, "", hash);
  setActive(hash);
  if (reduce) { window.scrollTo({ top: to, behavior: "instant" }); return; }
  const from = window.scrollY, dist = to - from;
  const dur = Math.min(1100, Math.max(500, Math.abs(dist) * 0.35));
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / dur);
    window.scrollTo({ top: from + dist * ease(t), behavior: "instant" });
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Top-bar links: on-page links glide to their section (eased, ~0.8 s) and the current section stays highlighted. */
export default function NavLinks({ items }: { items: readonly Item[] }) {
  const [active, setActive] = useState<string | null>(null);

  // Highlight the section in view
  useEffect(() => {
    const ids = items.filter(([, h]) => h.startsWith("#")).map(([, h]) => h.slice(1));
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(`#${e.target.id}`);
    }, { rootMargin: "-45% 0px -50% 0px" });
    els.forEach((el) => io.observe(el));
    const top = () => { if (window.scrollY < 200) setActive(null); };
    window.addEventListener("scroll", top, { passive: true });
    return () => { io.disconnect(); window.removeEventListener("scroll", top); };
  }, [items]);

  return (
    <nav className="hidden items-center gap-1 lg:flex">
      {items.map(([l, h]) => {
        const on = active === h;
        const cls = `font-bit border-2 px-2.5 py-0.5 text-[20px] transition-[background-color,border-color,transform] duration-200 ${on ? "border-[#12372A] bg-[#8BCB4A] -translate-y-px" : "border-transparent hover:border-[#12372A] hover:bg-white"}`;
        return h.startsWith("#")
          ? <a key={l} href={h} onClick={(e) => glide(e, h, setActive)} aria-current={on ? "true" : undefined} className={cls}>{l}</a>
          : <Link key={l} href={h} className={cls}>{l}</Link>;
      })}
    </nav>
  );
}
