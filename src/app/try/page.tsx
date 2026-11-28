import type { Metadata, Viewport } from "next";
import TryChatLoader from "@/components/TryChatLoader";

export const metadata: Metadata = {
  title: "Try the bot · Nagrik AI",
  description: "Chat with the Nagrik AI bot: send a photo, voice note or message about a civic problem anywhere in India and see where it goes.",
};
export const viewport: Viewport = { themeColor: "#ffffff", viewportFit: "cover" };

export default function TryPage() {
  return (
    <main className="app-screen h-dvh bg-white text-ink">
      <TryChatLoader />
    </main>
  );
}
