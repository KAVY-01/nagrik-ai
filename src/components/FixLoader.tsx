"use client";
import dynamic from "next/dynamic";

// Client-only: reads the complaint id and key from the URL.
const FixUpload = dynamic(() => import("./FixUpload"), { ssr: false, loading: () => <div className="p-6 text-[15px] text-[#5d5d5d]">Loading…</div> });
export default function FixLoader() { return <FixUpload />; }
