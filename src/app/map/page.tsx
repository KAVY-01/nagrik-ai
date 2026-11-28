import type { Metadata, Viewport } from "next";
import MapLoader from "@/components/MapLoader";

export const metadata: Metadata = {
  title: "Live complaint map · Nagrik AI",
  description: "Civic complaints across India, sorted by AI and routed to the body that looks after each spot (ward-level in Indore).",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  viewportFit: "cover", // use the full screen on notched phones; safe areas handled in CSS
};

export default function MapPage() {
  return <MapLoader />;
}
