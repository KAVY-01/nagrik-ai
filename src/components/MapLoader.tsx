"use client";
import dynamic from "next/dynamic";

// Leaflet needs `window`, so the map only renders in the browser.
const ComplaintMap = dynamic(() => import("./ComplaintMap"), {
  ssr: false,
  loading: () => <div className="grid h-dvh place-items-center text-sm text-neutral-500">Loading map…</div>,
});

export default function MapLoader() {
  return <ComplaintMap />;
}
