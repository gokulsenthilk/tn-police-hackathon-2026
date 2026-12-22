import type { Metadata } from "next";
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
    <html lang="en" className="dark">
      <body className="min-h-screen bg-navy-950 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
