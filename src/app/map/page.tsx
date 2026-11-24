import type { Metadata, Viewport } from "next";
import MapLoader from "@/components/MapLoader";

export const metadata: Metadata = {
  title: "Live complaint map · Nagrik AI",
  description: "Civic complaints across Indore's 85 wards, sorted by AI and routed to IMC departments.",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  viewportFit: "cover", // use the full screen on notched phones; safe areas handled in CSS
};

export default function MapPage() {
  return <MapLoader />;
}
