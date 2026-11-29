import type { ReactNode } from "react";

// Pixel-art icons drawn from tiny bitmaps ("#" = filled). Crisp at any size.
const ICONS: Record<string, string[]> = {
  camera: ["..####..", "########", "#......#", "#..##..#", "#.#..#.#", "#..##..#", "#......#", "########"],
  pin: ["..####..", ".#....#.", "#..##..#", "#..##..#", ".#....#.", "..#..#..", "...##...", "........"],
  brain: [".##..##.", "#..##..#", "#.#..#.#", "#......#", "#.#..#.#", "#..##..#", ".##..##.", "...##..."],
  office: ["########", "#.#.#..#", "########", "#.#.#..#", "########", "#.#.#..#", "#..##..#", "########"],
  check: [".......#", "......##", ".....##.", "#...##..", "##.##...", ".###....", "..#.....", "........"],
  eye: ["........", "..####..", ".#....#.", "#..##..#", "#..##..#", ".#....#.", "..####..", "........"],
  heart: [".##..##.", "########", "########", "########", ".######.", "..####..", "...##...", "........"],
  warn: ["...##...", "...##...", "..#..#..", "..#..#..", ".#.##.#.", ".#....#.", "#..##..#", "########"],
  clock: ["..####..", ".#....#.", "#...#..#", "#...#..#", "#...###.", "#......#", ".#....#.", "..####.."],
  arrow: ["........", "....#...", "....##..", "#######.", "#######.", "....##..", "....#...", "........"],
  shield: ["########", "#......#", "#..##..#", "#.####.#", "#..##..#", ".#....#.", "..#..#..", "...##..."],
  chat: ["########", "#......#", "#.####.#", "#......#", "#.###..#", "########", ".##.....", "#......."],
};

export function PixelIcon({ name, size = 24, className = "" }: { name: keyof typeof ICONS | string; size?: number; className?: string }) {
  const rows = ICONS[name] ?? ICONS.check;
  return (
    <svg viewBox="0 0 8 8" width={size} height={size} className={`pixelated ${className}`} shapeRendering="crispEdges" aria-hidden fill="currentColor">
      {rows.flatMap((r, y) => [...r].map((c, x) => (c === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" /> : null)))}
    </svg>
  );
}

/** Retro window: striped title bar with a close box, thick outline, hard shadow. */
export function Win({ title, children, className = "", bodyClass = "p-4", right }: { title: string; children: ReactNode; className?: string; bodyClass?: string; right?: ReactNode }) {
  return (
    <div className={`win ${className}`}>
      <div className="win-bar">
        <span className="win-box" aria-hidden />
        <span className="win-title">{title}</span>
        <span className="flex-1" />
        {right}
      </div>
      <div className={bodyClass}>{children}</div>
    </div>
  );
}

/** Small bitmap label, like a status line. */
export function Bit({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`font-bit text-[19px] leading-none ${className}`}>{children}</span>;
}
