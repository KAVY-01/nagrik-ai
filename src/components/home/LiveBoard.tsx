"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CATEGORY_INFO } from "@/lib/categories";
import type { PublicComplaint } from "@/app/api/public/complaints/route";

const STATUS: Record<string, { label: string; cls: string }> = {
  open: { label: "Open", cls: "bg-sand text-forest-deep" },
  needs_confirmation: { label: "Checking", cls: "bg-sand text-forest-deep" },
  in_progress: { label: "Working", cls: "bg-ivory text-forest-deep" },
  resolved_pending: { label: "Fixed?", cls: "bg-ivory text-forest-deep" },
  closed: { label: "Closed", cls: "bg-forest-soft text-sand-light" },
  flagged: { label: "Flagged", cls: "bg-alert text-ivory" },
  needs_review: { label: "Review", cls: "bg-ivory text-forest-deep" },
};
const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 60 ? `${Math.max(m, 1)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
};

/** The live thing: real complaints from the database, set like a departure board. Tap a row to open it. */
export default function LiveBoard() {
  const [rows, setRows] = useState<PublicComplaint[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => fetch("/api/public/complaints", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { if (alive && Array.isArray(d.complaints)) setRows(d.complaints.slice(0, 9)); else if (alive) setFailed(true); })
      .catch(() => alive && setFailed(true));
    load();
    const id = setInterval(load, 30_000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  const list = rows ?? [];
  const openId = open ?? list[Math.min(3, list.length - 1)]?.public_id ?? null;

  return (
    <div data-ui className="overflow-hidden bg-forest-deep py-1">
      <ul className="flex flex-col gap-1" aria-live="polite">
        {rows === null && !failed && Array.from({ length: 6 }, (_, i) => (
          <li key={i} className="h-16 bg-forest/70 lg:h-[72px]" />
        ))}
        {failed && (
          <li className="t-body bg-forest px-5 py-6 text-sand-light">
            The live board couldn&apos;t load right now. <Link href="/map" className="underline underline-offset-4">Open the map</Link>.
          </li>
        )}
        {list.map((c) => {
          const info = CATEGORY_INFO[c.category];
          const st = c.overdue ? { label: "Overdue", cls: "bg-alert text-ivory" } : STATUS[c.status] ?? STATUS.open;
          const isOpen = c.public_id === openId;
          return (
            <li key={c.public_id}>
              <button
                onClick={() => setOpen(c.public_id)}
                aria-expanded={isOpen}
                className={`press grid w-full grid-cols-[1fr_auto] items-center gap-x-4 px-4 text-left lg:grid-cols-12 lg:px-5 ${isOpen ? "bg-marigold py-5 text-forest-deep lg:min-h-[216px] lg:items-start lg:py-6" : "h-16 bg-forest text-sand-light hover:bg-forest-soft lg:h-[72px]"}`}
              >
                <span className={"t-lead truncate font-display tracking-[-0.02em] lg:col-span-4"}>
                  {info?.label ?? c.category}
                </span>
                <span className="hidden tabular-nums lg:col-span-2 lg:block t-body">{c.public_id}</span>
                <span className="hidden truncate lg:col-span-2 lg:block t-body">Ward {c.ward_no ?? "—"}</span>
                <span className="hidden truncate lg:col-span-3 lg:block t-body">{c.department ?? "—"}</span>
                <span className={`justify-self-end px-3 py-1.5 t-small font-semibold lg:col-span-1 ${st.cls}`}>{st.label}</span>
                {isOpen && (
                  <span className="t-body col-span-2 mt-3 block leading-relaxed lg:col-span-12 lg:mt-5 lg:max-w-3xl">
                    {c.summary_en}
                    <span className="mt-1 block">
                      {c.public_id} · Ward {c.ward_no} {c.ward_name ? `(${c.ward_name})` : ""} · {c.department} · reported {ago(c.created_at)}
                      {c.upvotes > 0 ? ` · ${c.upvotes + 1} people reported it` : ""}
                    </span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
