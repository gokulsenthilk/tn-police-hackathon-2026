import type { Metadata, Viewport } from "next";
import { THEME_BOOT_SCRIPT } from "@/components/ThemeToggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kaval AI Honeypot | TN Police Cyber Crime Wing — Track 3",
  description:
    "Agentic AI-Powered Interactive Honeypots for Cybercrime Suspect Identification and Profiling — Tamil Nadu Police Hackathon 2026",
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
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[var(--bg)] text-[var(--text-primary)] antialiased selection:bg-[var(--accent-soft)]">
        {children}
      </body>
    </html>
  );
}
