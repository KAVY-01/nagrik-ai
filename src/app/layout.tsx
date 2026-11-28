import type { Metadata, Viewport } from "next";
import "./globals.css";


export const metadata: Metadata = {
  title: "Nagrik AI · Indore",
  description: "Report a civic problem in Indore on WhatsApp. AI sorts it, code routes it to the right IMC department, and every complaint is tracked on a live board.",
  icons: { icon: "/favicon.ico", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Nagrik AI", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#18191b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className="h-full antialiased">
      <head>
        {/* Reveal animations only when script runs; without it everything is simply visible. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://api.fontshare.com/v2/css?f[]=switzer@300,400,500&display=swap" rel="stylesheet" />
      </head>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
