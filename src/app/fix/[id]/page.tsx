import type { Metadata, Viewport } from "next";
import FixLoader from "@/components/FixLoader";

export const metadata: Metadata = { title: "Upload the fix photo · Nagrik AI", robots: { index: false } };
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function FixPage() {
  return <main className="min-h-dvh bg-white text-ink"><FixLoader /></main>;
}
