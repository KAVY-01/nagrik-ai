"use client";
import { useEffect, useRef } from "react";

/** Lights one name at a time in the departments sentence (every 2 s). Without script all names stay readable. */
export default function LitSentence({ lead, names, tail }: { lead: string; names: string[]; tail: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const spans = Array.from(el.querySelectorAll<HTMLElement>("[data-name]"));
    let i = 0;
    const lit = () => spans.forEach((s, j) => { s.style.color = j === i ? "var(--color-ink)" : ""; });
    lit();
    const t = setInterval(() => { i = (i + 1) % spans.length; lit(); }, 2000);
    return () => clearInterval(t);
  }, []);
  return (
    <p ref={ref} className="lit-list text-[clamp(22px,1rem+1.2vw,34px)] font-semibold leading-[1.3]">
      <span className="text-ink">{lead} </span>
      {names.map((n, i) => (
        <span key={n}><span data-name className="text-[#6e6e6b]">{n}</span>{i < names.length - 1 ? ", " : ""}</span>
      ))}
      <span className="text-[#6e6e6b]">{tail}</span>
    </p>
  );
}
