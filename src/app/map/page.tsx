import type { Metadata } from "next";
import MapLoader from "@/components/MapLoader";

export const metadata: Metadata = {
  title: "Live complaint map · Nagrik AI",
  description: "Civic complaints across Indore's 85 wards, sorted by AI and routed to IMC departments.",
};

export default function MapPage() {
  return <MapLoader />;
}
