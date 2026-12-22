import type { Metadata } from "next";
import { THEME_BOOT_SCRIPT } from "@/components/ThemeToggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kaval AI Investigator | TN Police Cyber Crime Wing — Track 1",
  description:
    "Offline Agentic AI Investigation Chat & CoWork System for Tamil Nadu Police Cyber Crime Wing (TN Police Hackathon 2026).",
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
      <body className="min-h-screen bg-[var(--bg)] text-[var(--text-primary)] antialiased">
        {children}
      </body>
    </html>
  );
}
