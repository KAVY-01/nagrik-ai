import type { Metadata, Viewport } from "next";
import AppFrame from "@/components/AppFrame";

export const metadata: Metadata = {
  title: "Nagrik AI app",
  description: "Nagrik AI as a phone app: report a civic problem with a photo, voice note or text.",
};
export const viewport: Viewport = { themeColor: "#12372a" };

export default function AppPage() {
  return <AppFrame />;
}
