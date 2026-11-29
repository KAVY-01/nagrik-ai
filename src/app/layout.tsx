import type { Metadata, Viewport } from "next";
import { DotGothic16, Inter, VT323 } from "next/font/google";
import "./globals.css";

// Pixel design system: DotGothic16 (thin, readable pixel face) for headings and buttons, VT323 (bitmap) for labels and window titles, Inter for reading.
const text = Inter({ variable: "--font-inter", subsets: ["latin"] });
const pixel = DotGothic16({ variable: "--font-pixel", subsets: ["latin"], weight: "400" });
const bit = VT323({ variable: "--font-bit", subsets: ["latin"], weight: "400" });


export const metadata: Metadata = {
  title: "Nagrik AI · Report civic problems",
  description: "Report a civic problem on WhatsApp with a photo or a Hindi voice note. Nagrik AI sends it to the right city office, shows it on a public map, and only closes it when a new photo proves it is fixed and you agree.",
  icons: { icon: "/favicon.ico", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Nagrik AI", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#12372a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className={`${text.variable} ${pixel.variable} ${bit.variable} h-full antialiased`}>
      <head>
        {/* Reveal animations only when script runs; without it everything is simply visible. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
