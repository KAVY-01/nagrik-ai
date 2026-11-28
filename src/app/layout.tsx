import type { Metadata, Viewport } from "next";
import { Figtree, League_Spartan } from "next/font/google";
import "./globals.css";

const text = Figtree({ variable: "--font-figtree", subsets: ["latin"], weight: ["400", "600"] });
const display = League_Spartan({ variable: "--font-league", subsets: ["latin"], weight: ["700"] });

export const metadata: Metadata = {
  title: "Nagrik AI · Indore",
  description: "Report a civic problem in Indore on WhatsApp. AI sorts it, code routes it to the right IMC department, and every complaint is tracked on a live board.",
  icons: { icon: "/favicon.ico", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Nagrik AI", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#1f3d2b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${text.variable} ${display.variable} h-full antialiased`}>
      <head>
        {/* Reveal animations only when script runs; without it everything is simply visible. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
