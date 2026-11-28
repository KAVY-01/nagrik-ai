import type { Metadata } from "next";
import OfficerLoader from "@/components/OfficerLoader";

export const metadata: Metadata = { title: "Officer queue · Nagrik AI", robots: { index: false } };

export default function OfficerPage() {
  return <OfficerLoader />;
}
