import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, JetBrains_Mono, Noto_Sans_Tamil } from "next/font/google";
import { THEME_BOOT_SCRIPT } from "@/components/ThemeToggle";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans-en",
  display: "swap",
});

const notoSansTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans-ta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Kaval AI Investigator | TN Police Cyber Crime Wing — Track 1",
  description:
    "Offline Agentic AI Investigation Chat & CoWork System for Tamil Nadu Police Cyber Crime Wing (TN Police Hackathon 2026).",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${ibmPlexSans.variable} ${notoSansTamil.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[var(--bg)] font-sans text-[var(--text-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
