"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { CATEGORY_INFO } from "@/lib/categories";
import type { PublicComplaint } from "@/app/api/public/complaints/route";

const day = (iso: string | null) => iso ? new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric" }) : "—";
const STATUS: Record<string, string> = { open: "Open", needs_confirmation: "Open", needs_review: "Open", in_progress: "Being fixed", resolved_pending: "Confirming", closed: "Fixed", flagged: "Fix rejected" };

/** Glass card in the hero: the two newest real complaints, like a live ticket stub. */
export default function HeroTicket() {
  const [rows, setRows] = useState<PublicComplaint[] | null>(null);
  useEffect(() => {
    fetch("/api/public/complaints", { cache: "no-store" }).then((r) => r.json())
      .then((d) => Array.isArray(d.complaints) && setRows(d.complaints.filter((c: PublicComplaint) => c.status !== "flagged").slice(0, 2)))
      .catch(() => setRows([]));
  }, []);
  return (
    <div className="glass w-[300px] rounded-[22px] p-4 text-sand-light">
      <div className="flex items-center justify-between text-[13px]">
        <span className="flex items-center gap-2"><span className="h-2 w-2 animate-pulse rounded-full bg-marigold" /> Live in Indore</span>
        <Link href="/map" className="text-sand-light/70 hover:text-sand-light">Map →</Link>
      </div>
      <div className="mt-3 grid gap-2">
        {(rows ?? [null, null]).map((c, i) => (
          <div key={c?.public_id ?? i} className="rounded-2xl bg-[#0b1428]/45 p-3.5">
            {c ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-[14.5px] font-medium">{CATEGORY_INFO[c.category]?.label ?? c.category}</div>
                    <div className="truncate text-[12.5px] text-sand-light/65">Ward {c.ward_no}{c.ward_name ? `, ${c.ward_name}` : ""}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-sand-light/15 px-2 py-0.5 text-[11.5px]">{c.overdue ? "Overdue" : STATUS[c.status] ?? "Open"}</span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
                  <div><div className="text-sand-light/55">Reported</div><div className="mt-0.5 text-[15px] font-medium">{day(c.created_at)}</div></div>
                  <div className="text-right"><div className="text-sand-light/55">Fix by</div><div className="mt-0.5 text-[15px] font-medium">{day(c.sla_due_at)}</div></div>
                </div>
              </>
            ) : <div className="h-[86px] animate-pulse rounded-xl bg-sand-light/5" />}
          </div>
        ))}
      </div>
    </div>
  );
}
