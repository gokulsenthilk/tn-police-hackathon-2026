"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  ChevronDown,
  FileSearch,
  Globe,
  HelpCircle,
  MessageSquare,
  Network,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button, SearchInput } from "@/components/ui";
import { NavTab } from "./Sidebar";

interface Props {
  onStartTour: () => void;
  onNavigate: (tab: NavTab) => void;
}

const WORKFLOW_CARDS: Array<{
  step: string;
  title: string;
  titleTa: string;
  desc: string;
  cta: string;
  tab: NavTab;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    step: "Step 1",
    title: "Live Honeypot Chats",
    titleTa: "நேரடி ஹனிபாட் உரையாடல்கள்",
    desc: "Manage authorised decoy conversations on Telegram, WhatsApp, and Instagram. Test scammer messages, watch safety Auto-Pause, or perform manual Officer Takeover.",
    cta: "Open Live Chats",
    tab: "conversations",
    icon: MessageSquare,
  },
  {
    step: "Step 2",
    title: "Inspect Fake Stores Safely",
    titleTa: "போலி கடைகளை பாதுகாப்பாக ஆய்வு செய்",
    desc: "Run the passive store agent on built-in test storefronts (/store-a & /store-b) to extract UPI, bank, and QR details with zero payment.",
    cta: "Open Fake Stores",
    tab: "ecommerce",
    icon: Globe,
  },
  {
    step: "Step 3",
    title: "Review Shared Links",
    titleTa: "தளங்களுக்கு இடையேயான தொடர்புகள்",
    desc: "Inspect cross-platform links where suspects reuse the same UPI ID, phone, or bank account — approve or reject every association.",
    cta: "Open Shared Links",
    tab: "correlation",
    icon: Network,
  },
  {
    step: "Step 4",
    title: "Suspect Profiles & Export",
    titleTa: "சந்தேக நபர் அறிக்கை & பதிவிறக்கம்",
    desc: "Review unified dossiers with confidence scores, add officer remarks, and download watermarked DRAFT HTML, JSON, or CSV evidence bundles.",
    cta: "Open Suspect Profiles",
    tab: "profiles",
    icon: FileSearch,
  },
  {
    step: "Setup",
    title: "Cases & Platform Channels",
    titleTa: "வழக்குகள் & தள இணைப்புகள்",
    desc: "Add a new suspect lead or check the status of all 6 messaging and storefront connectors.",
    cta: "Open Cases & Channels",
    tab: "cases",
    icon: Briefcase,
  },
  {
    step: "Audit",
    title: "Tamper-Proof Audit Log",
    titleTa: "பாதுகாப்பான தணிக்கை பதிவு",
    desc: "Review every AI reply, safety auto-pause, officer takeover, and export recorded with a cryptographic SHA-256 chain.",
    cta: "Open Audit Log",
    tab: "audit",
    icon: ShieldCheck,
  },
];

const GLOSSARY = [
  { term: "Interactive Honeypot", plain: "An officer-approved decoy conversation that safely keeps a scammer talking so they reveal their bank, UPI, or wallet details.", ta: "மோசடியாளரின் வங்கி மற்றும் UPI விவரங்களைப் பாதுகாப்பாகப் பெற உதவும் மாதிரி உரையாடல்." },
  { term: "Non-Entrapment Persona", plain: "The AI never tricks or pressures someone into a crime; it only responds passively like a cautious citizen to gather verifiable payment leads.", ta: "யாரையும் தூண்டாமல் சாதாரண குடிமகன் போல பதிலளித்து ஆதாரம் சேகரிக்கும் முறை." },
  { term: "Safety Auto-Pause", plain: "Automatic safety stop triggered if a scammer asks for an OTP, password, or remote-access app like AnyDesk — hands control to an officer immediately.", ta: "OTP அல்லது AnyDesk கேட்டால் உடனே உரையாடலை நிறுத்தும் பாதுகாப்பு வசதி." },
  { term: "Officer Takeover", plain: "One-click switch allowing the Investigating Officer to pause the AI and type replies directly in the chat.", ta: "AI-ஐ நிறுத்தி அதிகாரி நேரடியாகப் பதிலளிக்கும் கட்டுப்பாடு." },
  { term: "Cross-Platform Link", plain: "When two scam accounts on different apps (e.g., Telegram and a fake store) share the same UPI ID, phone, or bank account.", ta: "வேறுவேறு தளங்களில் உள்ள கணக்குகள் ஒரே UPI அல்லது தொலைபேசி எண்ணைப் பயன்படுத்துவது." },
  { term: "DRAFT Suspect Dossier", plain: "A compiled intelligence summary marked DRAFT with a SHA-256 integrity seal, requiring official KYC/CDR verification before court use.", ta: "பாதுகாப்பு முத்திரையுடன் கூடிய சந்தேக நபர் வரைவு அறிக்கை." },
];

const FAQS = [
  {
    q: "Does the AI ever send real money, OTPs, or personal details to scammers?",
    a: "Never. Zero payments are executed, zero real citizen PII is submitted, and any request for OTPs, passwords, or remote apps (AnyDesk/TeamViewer) immediately triggers Safety Auto-Pause.",
  },
  {
    q: "Can an officer step in and take over any live chat?",
    a: "Yes. Inside Live Chats, click Take Over or Pause at any moment to stop automated replies and send manual officer responses.",
  },
  {
    q: "Are cross-platform links treated as proof of guilt?",
    a: "No. Every shared indicator link is treated as an investigative lead only until an officer reviews and approves it, and statutory KYC/CDR checks confirm identity.",
  },
  {
    q: "Where do I switch language (EN / தமிழ்), enlarge text, or open the Audit Log?",
    a: "Click the Officer pill on the top-right corner of the navbar to switch English/தமிழ், change Text Size (Normal/Large), toggle Light/Dark mode, or open the Audit Log.",
  },
];

export default function HelpGuideView({ onStartTour, onNavigate }: Props) {
  const [query, setQuery] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const q = query.trim().toLowerCase();
  const filteredGlossary = GLOSSARY.filter(
    (g) => !q || [g.term, g.plain, g.ta].join(" ").toLowerCase().includes(q)
  );

  return (
    <div className="min-w-0 space-y-4">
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
              Learn Kaval AI Honeypot in 2 Minutes
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)]">
              Designed for Investigating Officers — no technical expertise needed. Take the interactive
              6-step guided tour or browse the simple workflow and glossary below.
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Button variant="primary" className="w-full sm:w-auto" icon={<Play className="h-3.5 w-3.5" />} onClick={onStartTour}>
              Start Guided Tour (6 Steps)
            </Button>
            <Button variant="outline" className="w-full sm:w-auto" icon={<ArrowLeft className="h-3.5 w-3.5" />} onClick={() => onNavigate("overview")}>
              Back to Overview
            </Button>
          </div>
        </div>
        <div className="grid gap-2 border-t border-[var(--border)] bg-[var(--surface-inset)] px-4 py-3 text-xs sm:grid-cols-3 sm:px-6">
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--ok)]" />
            <span><strong className="text-[var(--text-primary)]">Safety Auto-Pause:</strong> Stops on OTP/AnyDesk</span>
          </div>
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <BookOpen className="h-4 w-4 shrink-0 text-[var(--info)]" />
            <span><strong className="text-[var(--text-primary)]">Officer Takeover:</strong> Full manual override</span>
          </div>
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span><strong className="text-[var(--text-primary)]">Zero Payments:</strong> Passive store inspection</span>
          </div>
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">Step-by-Step Honeypot Guide</span>
          <span className="text-[11px] text-[var(--text-muted)]">Click any card to open that workspace</span>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {WORKFLOW_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="flex min-w-0 flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-inset)] p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="k-badge k-badge-accent">{card.step}</span>
                    <Icon className="h-4 w-4 text-[var(--accent)]" />
                  </div>
                  <h3 className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">{card.title}</h3>
                  <div lang="ta" className="font-ta mt-0.5 text-[11px] text-[var(--text-muted)]">{card.titleTa}</div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{card.desc}</p>
                </div>
                <div className="mt-3 pt-2">
                  <Button size="sm" variant="outline" className="w-full" onClick={() => onNavigate(card.tab)}>
                    {card.cta}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">
            <Search className="h-3.5 w-3.5 text-[var(--info)]" />
            Simple Terms Explained
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">{filteredGlossary.length} terms</span>
        </div>
        <div className="space-y-3 p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Search a term (e.g., Honeypot, Takeover, Dossier)..." aria-label="Search glossary" />
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGlossary.map((item) => (
              <div key={item.term} className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3 text-xs">
                <div className="font-bold text-[var(--text-primary)]">{item.term}</div>
                <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">{item.plain}</p>
                <p lang="ta" className="font-ta mt-1.5 text-[11px] text-[var(--text-muted)]">{item.ta}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">Frequently Asked Questions</span>
        </div>
        <div className="divide-y divide-[var(--border)]">
          {FAQS.map((item, idx) => {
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
                  <ChevronDown className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${isOpen ? "rotate-180" : ""}`} />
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
