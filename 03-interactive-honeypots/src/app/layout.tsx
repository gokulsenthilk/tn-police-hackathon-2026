import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kaval AI Honeypot | TN Police Cyber Crime Wing — Track 3",
  description:
    "Agentic AI-Powered Interactive Honeypots for Cybercrime Suspect Identification and Profiling — Tamil Nadu Police Hackathon 2026",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#060b16] text-slate-200 antialiased selection:bg-amber-500/30 selection:text-amber-100">
        {children}
      </body>
    </html>
  );
}
