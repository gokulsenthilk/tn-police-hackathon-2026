"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  FileText,
  FolderOpen,
  HelpCircle,
  Landmark,
  LayoutGrid,
  MessageSquareText,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button, SearchInput } from "@/components/ui";

export type HelpTargetTab =
  | "DASHBOARD"
  | "CHAT"
  | "EVIDENCE"
  | "FINANCIAL"
  | "CRYPTO"
  | "TELECOM"
  | "ANALYTICS"
  | "COWORK"
  | "REPORT"
  | "AUDIT";

interface Props {
  onStartTour: () => void;
  onNavigate: (tab: HelpTargetTab) => void;
  onBackToCases: () => void;
}

const WORKFLOW_CARDS: Array<{
  step: string;
  title: string;
  titleTa: string;
  description: string;
  actionLabel: string;
  target: HelpTargetTab;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    step: "Step 1",
    title: "Open or Upload a Case",
    titleTa: "வழக்கை திறக்கவும் அல்லது பதிவேற்றவும்",
    description:
      "View all active cybercrime cases on the dashboard, or upload an NCRP money-trail Excel/CSV file to create a case in seconds.",
    actionLabel: "Go to All Cases",
    target: "DASHBOARD",
    icon: LayoutGrid,
  },
  {
    step: "Step 2",
    title: "Add Case Files Safely",
    titleTa: "வழக்கு கோப்புகளை பாதுகாப்பாக சேர்க்கவும்",
    description:
      "Add bank statements, call logs, or scanned PDFs. Original files stay read-only and are sealed automatically so nothing can be tampered with.",
    actionLabel: "Open Case Files",
    target: "EVIDENCE",
    icon: FolderOpen,
  },
  {
    step: "Step 3",
    title: "Ask AI in English or தமிழ்",
    titleTa: "ஆங்கிலம் அல்லது தமிழில் AI-யிடம் கேட்கவும்",
    description:
      "Type plain questions like 'Where did the money go?' or pick a starter question. Click any blue proof pill to view the exact source row.",
    actionLabel: "Open Ask AI",
    target: "CHAT",
    icon: MessageSquareText,
  },
  {
    step: "Step 4",
    title: "Trace Money, Crypto & Calls",
    titleTa: "பணம், கிரிப்டோ & அழைப்புகளை கண்காணிக்கவும்",
    description:
      "Inspect layer-by-layer bank transfers, crypto USDT wallets, phone/tower logs, and the visual connection map under Investigate.",
    actionLabel: "Open Money Trail",
    target: "FINANCIAL",
    icon: Landmark,
  },
  {
    step: "Step 5",
    title: "Draft Notices & Court Report",
    titleTa: "அறிவிப்புகள் & நீதிமன்ற அறிக்கை உருவாக்கவும்",
    description:
      "Approve recommended next steps, draft Section 94/106 BNSS bank/telecom notices, and download the 18-section Word or PDF court report.",
    actionLabel: "Open Notices & Report",
    target: "COWORK",
    icon: FileText,
  },
  {
    step: "Admin",
    title: "Audit Log & Privacy Exports",
    titleTa: "தணிக்கை பதிவு & நிர்வாகம்",
    description:
      "Every action across all cases is logged with a tamper-proof seal. System Admins can export activity logs and privacy-safe case bundles.",
    actionLabel: "Open System Audit",
    target: "AUDIT",
    icon: ShieldCheck,
  },
];

const GLOSSARY_ITEMS = [
  {
    term: "NCRP / CFCFRMS Excel",
    plain: "National Cybercrime Reporting Portal money-trail spreadsheet showing where stolen money moved.",
    ta: "தேசிய சைபர் குற்ற புகார் தளத்தின் பணப் பாதை எக்செல் கோப்பு.",
  },
  {
    term: "Layer 1 / Layer 2 Accounts",
    plain: "Layer 1 is the first bank account that received the victim's money; Layer 2 is the next account it was transferred to.",
    ta: "அடுக்கு 1 என்பது பாதிக்கப்பட்டவரின் பணம் முதலில் சென்ற கணக்கு; அடுக்கு 2 என்பது அடுத்து அனுப்பப்பட்ட கணக்கு.",
  },
  {
    term: "CDR (Call Detail Records)",
    plain: "Telecom log showing who called whom, call timing, duration, and which cell tower was used.",
    ta: "அழைப்பு விவரப் பதிவு — யார், யாருக்கு, எப்போது, எங்கிருந்து அழைத்தார்கள் என்ற தகவல்.",
  },
  {
    term: "CAF (SIM Owner Details)",
    plain: "Customer Application Form showing the registered name and details of the person who owns a SIM card.",
    ta: "சிம் கார்டு உரிமையாளரின் பதிவு செய்யப்பட்ட பெயர் மற்றும் முகவரி விவரம்.",
  },
  {
    term: "IPDR (Internet Logs)",
    plain: "Internet session log showing IP addresses and times when a mobile number accessed the internet.",
    ta: "இணைய பயன்பாட்டு பதிவு — IP முகவரி மற்றும் நேர விவரங்கள்.",
  },
  {
    term: "IMEI & IMSI",
    plain: "IMEI is the unique serial number of a mobile phone handset; IMSI is the unique ID of the SIM card inside it.",
    ta: "IMEI என்பது மொபைல் கருவியின் அடையாள எண்; IMSI என்பது சிம் கார்டின் அடையாள எண்.",
  },
  {
    term: "Crypto Wallet & USDT",
    plain: "Digital currency accounts where scammers sometimes convert stolen rupees. Unknown wallets stay labeled Unattributed.",
    ta: "திருடப்பட்ட பணம் மாற்றப்படும் டிஜிட்டல் கிரிப்டோ பணப்பைகள்.",
  },
  {
    term: "Section 94 / 106 BNSS Notice",
    plain: "Official police notice sent to a bank or telecom company requesting records or an account hold. This app only creates a DRAFT for officer review.",
    ta: "வங்கி அல்லது தொலைத்தொடர்பு நிறுவனத்திடம் தகவல் / கணக்கு முடக்கம் கோரும் அதிகாரப்பூர்வ வரைவு அறிவிப்பு.",
  },
  {
    term: "Tamper-Proof Seal (SHA-256)",
    plain: "A unique digital fingerprint calculated on every file and log entry so courts can verify nothing was edited.",
    ta: "கோப்புகள் மாற்றப்படவில்லை என்பதை உறுதிப்படுத்தும் டிஜிட்டல் பாதுகாப்பு முத்திரை.",
  },
];

const FAQ_ITEMS = [
  {
    q: "Does this website freeze a bank account automatically?",
    a: "No. Clicking 'Draft Bank Hold / Info Notice' only creates a DRAFT Section 94/106 BNSS notice for the Investigating Officer to review, print, or send through official channels. No live bank or telecom API is ever contacted.",
  },
  {
    q: "Does any case file or chat question go to the internet?",
    a: "No. Kaval Investigator runs 100% offline on this workstation. All uploaded files, AI questions, and reports stay completely local.",
  },
  {
    q: "Can uploading a file modify or damage my original Excel or CDR file?",
    a: "Never. Files are read in read-only mode, sealed with a SHA-256 digital fingerprint, and any generated notices or reports are saved in a separate output folder.",
  },
  {
    q: "How can I verify where an AI answer came from?",
    a: "Every AI answer includes clickable blue Proof tags (showing the exact file name and row number). Clicking any tag opens the original unaltered file with that exact line highlighted.",
  },
  {
    q: "What is the difference between Investigating Officer and System Admin?",
    a: "Investigating Officers can open cases, upload files, ask AI questions, trace money/calls, and generate notices or court reports. System Admins cannot query cases or edit evidence, but can download the tamper-proof Activity Log and export privacy-safe (redacted) case files.",
  },
  {
    q: "How do I lock my screen when stepping away from my desk?",
    a: "Open the Officer menu in the top-right corner and click Lock Screen. The app also auto-locks automatically based on the Auto-lock timer in the bottom-left sidebar.",
  },
];

export default function HelpGuideView({
  onStartTour,
  onNavigate,
  onBackToCases,
}: Props) {
  const [glossaryQuery, setGlossaryQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const q = glossaryQuery.trim().toLowerCase();
  const filteredGlossary = GLOSSARY_ITEMS.filter((item) =>
    !q
      ? true
      : [item.term, item.plain, item.ta].join(" ").toLowerCase().includes(q)
  );

  return (
    <div className="min-w-0 space-y-4">
      {/* Hero Banner */}
      <div className="k-panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 px-4 py-5 sm:px-6">
          <div className="min-w-0 flex-1">
            <div className="k-section-eyebrow flex-wrap">
              <HelpCircle className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Help Center &amp; Officer Guide</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                உதவி மையம் &amp; வழிகாட்டி
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold tracking-[-0.015em] text-[var(--text-primary)]">
              Learn Kaval Investigator in 2 Minutes
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)]">
              Designed for Investigating Officers — no technical background needed. Take the interactive
              guided tour to walk through every screen live, or browse the simple workflow and plain-English glossary below.
            </p>
            <p lang="ta" className="font-ta mt-1.5 text-xs text-[var(--text-muted)]">
              தொழில்நுட்ப அறிவு தேவையில்லை — கீழே உள்ள வழிகாட்டிய சுற்றுலாவைத் தொடங்கி அனைத்து வசதிகளையும் எளிதாகப் புரிந்துகொள்ளலாம்.
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Button
              variant="primary"
              className="w-full sm:w-auto"
              icon={<Play className="h-3.5 w-3.5" />}
              onClick={onStartTour}
            >
              Start Guided Tour (7 Steps)
            </Button>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              icon={<ArrowLeft className="h-3.5 w-3.5" />}
              onClick={onBackToCases}
            >
              Back to All Cases
            </Button>
          </div>
        </div>

        <div className="grid gap-2 border-t border-[var(--border)] bg-[var(--surface-inset)] px-4 py-3 text-xs sm:grid-cols-3 sm:px-6">
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--ok)]" />
            <span><strong className="text-[var(--text-primary)]">100% Offline:</strong> Case files never leave this PC</span>
          </div>
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <BookOpen className="h-4 w-4 shrink-0 text-[var(--info)]" />
            <span><strong className="text-[var(--text-primary)]">Proof-Linked:</strong> Every AI answer shows its source row</span>
          </div>
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span><strong className="text-[var(--text-primary)]">Safe Drafts Only:</strong> Never auto-freezes any account</span>
          </div>
        </div>
      </div>

      {/* Step-by-Step Workflow Cards */}
      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">Step-by-Step Investigation Guide</span>
          <span className="text-[11px] text-[var(--text-muted)]">Click any card to jump directly to that screen</span>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {WORKFLOW_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="flex min-w-0 flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-inset)] p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="k-badge k-badge-accent">{card.step}</span>
                    <Icon className="h-4 w-4 text-[var(--accent)]" />
                  </div>
                  <h3 className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">
                    {card.title}
                  </h3>
                  <div lang="ta" className="font-ta mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {card.titleTa}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {card.description}
                  </p>
                </div>
                <div className="mt-3 pt-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => onNavigate(card.target)}
                  >
                    {card.actionLabel}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Plain-English Glossary */}
      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">
            <Search className="h-3.5 w-3.5 text-[var(--info)]" />
            Simple Cybercrime Terms Explained
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">
            {filteredGlossary.length} terms
          </span>
        </div>
        <div className="space-y-3 p-4">
          <SearchInput
            value={glossaryQuery}
            onChange={setGlossaryQuery}
            placeholder="Search a term (e.g., CDR, IMEI, Layer 1, BNSS, SHA-256)..."
            aria-label="Search cybercrime glossary"
          />
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGlossary.map((item) => (
              <div
                key={item.term}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3 text-xs"
              >
                <div className="font-bold text-[var(--text-primary)]">{item.term}</div>
                <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">{item.plain}</p>
                <p lang="ta" className="font-ta mt-1.5 text-[11px] text-[var(--text-muted)]">
                  {item.ta}
                </p>
              </div>
            ))}
          </div>
          {filteredGlossary.length === 0 && (
            <p className="text-xs text-[var(--text-muted)]">No matching terms found.</p>
          )}
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">Frequently Asked Questions</span>
        </div>
        <div className="divide-y divide-[var(--border)]">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--surface-hover)] sm:px-5"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="bg-[var(--surface-inset)] px-4 pb-4 pt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:px-5">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
