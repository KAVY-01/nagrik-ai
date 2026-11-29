"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CATEGORY_INFO } from "@/lib/categories";
import type { PublicComplaint } from "@/app/api/public/complaints/route";

// One clear status per complaint, in plain words.
const STATUS: Record<string, { label: string; cls: string }> = {
  open: { label: "Open", cls: "bg-[#E8EDE3] text-[#12372A]" },
  needs_confirmation: { label: "Open", cls: "bg-[#E8EDE3] text-[#12372A]" },
  needs_review: { label: "Open", cls: "bg-[#E8EDE3] text-[#12372A]" },
  in_progress: { label: "Being fixed", cls: "bg-[#E2ECFA] text-[#1E4F9A]" },
  resolved_pending: { label: "Waiting for citizen", cls: "bg-[#FBEFD5] text-[#8A5A0B]" },
  closed: { label: "Fixed", cls: "bg-[#D9F2C4] text-[#2E5A10]" },
  flagged: { label: "Fake fix caught", cls: "bg-[#FBE3DF] text-[#A3271B]" },
};
const OVERDUE = { label: "Overdue", cls: "bg-[#FBE3DF] text-[#A3271B]" };
const URGENT = { label: "Urgent", cls: "bg-[#d92d20] text-white" };

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 60 ? `${Math.max(m, 1)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
};

/** Real complaints from the database as a clean list: what, where, when, status. Tap a row for details. */
export default function LiveBoard() {
  const [rows, setRows] = useState<PublicComplaint[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () => fetch("/api/public/complaints", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { if (alive && Array.isArray(d.complaints)) setRows(d.complaints.slice(0, 6)); else if (alive) setFailed(true); })
      .catch(() => alive && setFailed(true));
    load();
    const id = setInterval(load, 30_000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  return (
    <div className="text-[#12372A]">
      <ul aria-live="polite">
        {rows === null && !failed && Array.from({ length: 4 }, (_, i) => (
          <li key={i} className="px-dash flex items-center gap-4 bg-white px-5 py-4">
            <span className="h-10 w-10 border-2 border-[#12372A] bg-[#E8EDE3]" />
            <span className="h-4 w-1/2 bg-[#E8EDE3]" />
          </li>
        ))}
        {failed && (
          <li className="px-5 py-6 text-[15px] text-[#55625A]">
            Couldn&apos;t load complaints right now. <Link href="/map" className="font-medium text-[#12372A] underline underline-offset-4">Open the map</Link>
          </li>
        )}
        {rows?.length === 0 && <li className="px-5 py-6 text-[15px] text-[#55625A]">No open complaints right now.</li>}
        {rows?.map((c) => {
          const info = CATEGORY_INFO[c.category];
          const st = c.overdue ? OVERDUE : c.urgent && ["open", "in_progress", "needs_confirmation", "needs_review"].includes(c.status) ? URGENT : STATUS[c.status] ?? STATUS.open;
          const isOpen = c.public_id === open;
          // Outside Indore there is no ward: name the body it went to (e.g. "Gram Panchayat of Panda").
          const where = c.ward_no ? `Ward ${c.ward_no}, ${c.ward_name}` : (c.authority ?? c.ward_name ?? "");
          return (
            <li key={c.public_id} className="px-dash bg-white last:bg-none">
              <button onClick={() => setOpen(isOpen ? null : c.public_id)} aria-expanded={isOpen}
                className="flex w-full items-center gap-4 px-4 py-3.5 text-left transition hover:bg-[#F4F6F1] md:px-5">
                <span className="grid h-10 w-10 shrink-0 place-items-center border-2 border-[#12372A] bg-[#D9F2C4]" aria-hidden>
                  <CatIcon cat={c.category} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-medium">{info?.label ?? c.category}</span>
                  <span className="block truncate text-[14px] text-[#55625A]">{where || "Location shared"} · {ago(c.created_at)}</span>
                </span>
                <span className={`font-bit shrink-0 border-2 border-[#12372A] px-2 py-0.5 text-[17px] leading-none ${st.cls}`}>{st.label}</span>
              </button>
              {isOpen && (
                <div className="anim-fade px-4 pb-5 pl-[72px] text-[15px] leading-relaxed md:px-5 md:pl-[76px]">
                  <p>{c.summary_en}</p>
                  <p className="mt-1 text-[14px] text-[#55625A]">
                    {c.public_id} · Sent to {c.authority ? `${c.authority} · ` : ""}{c.department ?? "the zonal office"}{c.upvotes > 0 ? ` · ${c.upvotes + 1} people reported it` : ""}
                  </p>
                  <Link href={`/map?focus=${c.public_id}`} className="px-btn mt-3 h-9 bg-[#8BCB4A] px-3.5 text-[14px]">Show on map →</Link>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Simple line icon per problem type. */
function CatIcon({ cat }: { cat: string }) {
  const d: Record<string, string> = {
    pothole_road: "M3 18h18M6 14l3-6h6l3 6M10 14h4",
    garbage_dump: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
    dustbin_overflow: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
    garbage_vehicle: "M3 16V7h11v9M14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
    streetlight: "M12 21V9M8 9h8l-1-4H9L8 9Z",
    water_leak: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z",
    sewer_drainage: "M4 12h16M4 12a8 8 0 0 0 16 0M8 12v4M12 12v6M16 12v4",
    public_toilet: "M8 4h8v6H8zM6 10h12l-2 10H8L6 10Z",
    dead_animal: "M4 14c3-4 13-4 16 0M7 14v4M17 14v4M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  };
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d={d[cat] ?? "M12 3 2 20h20L12 3ZM12 10v4M12 17h.01"} />
    </svg>
  );
}
