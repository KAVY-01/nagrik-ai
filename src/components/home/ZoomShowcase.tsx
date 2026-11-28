"use client";
import { useEffect, useRef, useState } from "react";
import Image, { type StaticImageData } from "next/image";

type Stage = { scale: number; origin: string; caption: string };

/** One frame, three distances: the same photo, closer at each scroll stage. Pinned on screen while it plays. */
export default function ZoomShowcase({ src, alt, first, second, stages }: { src: StaticImageData; alt: string; first: string; second: string; stages: Stage[] }) {
  const [stage, setStage] = useState(0);
  const markers = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) setStage(Number((e.target as HTMLElement).dataset.stage));
    }, { rootMargin: "-50% 0px -50% 0px" });
    markers.current.forEach((m) => m && io.observe(m));
    return () => io.disconnect();
  }, []);
  const s = stages[stage];
  return (
    <section className="relative bg-ivory" style={{ height: "230vh" }}>
      <div className="sticky top-0 flex h-[100svh] flex-col items-center justify-center overflow-hidden px-4 md:px-8">
        <h2 className="disp t-head text-center">{first}</h2>
        <div className="relative mt-4 flex items-start gap-8">
          <div className="zoom-frame relative aspect-[4/5] w-[70vw] max-w-[520px] overflow-hidden bg-sand md:h-[min(62svh,640px)] md:w-auto">
            <Image src={src} alt={alt} fill sizes="(min-width: 768px) 30vw, 70vw" className="object-cover grayscale"
              style={{ transform: `scale(${s.scale})`, transformOrigin: s.origin }} />
          </div>
          <p className="absolute left-full top-0 ml-10 hidden w-[24ch] t-lead leading-snug md:block" aria-live="polite">{s.caption}</p>
        </div>
        <p className={`disp t-head -mt-[0.3em] text-center transition-opacity duration-500 ${stage >= 1 ? "opacity-100" : "opacity-0"}`} aria-hidden={stage < 1}>{second}</p>
        <p className="mt-4 max-w-[34ch] text-center t-body leading-snug md:hidden" aria-live="polite">{s.caption}</p>
      </div>
      {stages.map((_, i) => (
        <div key={i} ref={(el) => { markers.current[i] = el; }} data-stage={i} className="absolute left-0 h-0 w-0" style={{ top: `${(i + 0.5) * 33}%` }} />
      ))}
    </section>
  );
}
