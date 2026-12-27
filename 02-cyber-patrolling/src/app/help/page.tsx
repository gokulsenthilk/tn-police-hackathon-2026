"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Activity,
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ClipboardList,
  GitBranch,
  HelpCircle,
  Play,
  Radar,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { Button, SearchInput } from "@/components/ui";
import { usePatrolShell } from "@/components/AppShell";

const WORKFLOW_CARDS = [
  {
    step: "Step 1",
    title: "Upload NCRP Complaints",
    titleTa: "NCRP புகார் கோப்பு பதிவேற்றம்",
    desc: "Load the ready-made Tamil Nadu demo batch or upload your daily NCRP CSV/Excel export. Every file gets a tamper-proof integrity seal.",
    href: "/intake",
    cta: "Open Upload NCRP",
    icon: Upload,
  },
  {
    step: "Step 2",
    title: "Run AI Patrol Agents",
    titleTa: "AI ரோந்து முகவர்களை இயக்கவும்",
    desc: "Six specialist agents automatically extract links, check payment red flags, inspect pages in a safe sandbox, and score each website.",
    href: "/patrol",
    cta: "Open Run Patrol",
    icon: Radar,
  },
  {
    step: "Step 3",
    title: "Review Queue & Draft Notices",
    titleTa: "சரிபார்ப்பு & வரைவு அறிவிப்பு",
    desc: "Review high-risk websites first. Once an officer confirms a finding, the draft Section 79(3)(b) takedown notice unlocks automatically.",
    href: "/queue",
    cta: "Open Review Queue",
    icon: ClipboardList,
  },
  {
    step: "Insights",
    title: "Website Links & Clusters",
    titleTa: "இணையதள தொடர்பு வரைபடம்",
    desc: "See which fraudulent domains share the same IP server, nameserver, SSL certificate, redirect target, or UPI payment ID.",
    href: "/graph",
    cta: "Open Website Links",
    icon: GitBranch,
  },
  {
    step: "Insights",
    title: "Monitoring & Re-Checks",
    titleTa: "கண்காணிப்பு & மறுஆய்வு",
    desc: "Re-check flagged domains to catch changed UPI IDs, new redirects, or sites coming back online after takedown.",
    href: "/monitoring",
    cta: "Open Re-Checks",
    icon: Activity,
  },
  {
    step: "Settings",
    title: "Risk Rules & Audit Log",
    titleTa: "மதிப்பீட்டு விதிகள் & தணிக்கை",
    desc: "Adjust transparent risk weights or inspect the tamper-proof hash-chained Audit Log recording every officer and AI action.",
    href: "/rules",
    cta: "Open Risk Rules",
    icon: Scale,
  },
];

const GLOSSARY = [
  { term: "NCRP Daily Export", plain: "Spreadsheet of cybercrime complaints downloaded from the National Cybercrime Reporting Portal.", ta: "தேசிய சைபர் குற்ற புகார் தளத்திலிருந்து பெறப்பட்ட தினசரி புகார் பட்டியல்." },
  { term: "Agentic Patrol", plain: "Six specialized AI helpers that extract links, check domains, detect payment traps, and rank websites automatically.", ta: "மோசடி இணையதளங்களைத் தானாக ஆய்வு செய்து மதிப்பிடும் 6 AI உதவியாளர்கள்." },
  { term: "Payment Red Flags", plain: "16 warning signs on fake checkout pages such as personal UPI handles, QR mismatches, or urgency timers.", ta: "போலி கட்டண பக்கங்களில் உள்ள 16 மோசடி எச்சரிக்கை அறிகுறிகள்." },
  { term: "Human-in-the-Loop Gate", plain: "AI classifications remain recommendations only — takedown notice drafts stay locked until an officer verifies the evidence.", ta: "அதிகாரி சரிபார்க்கும் வரை எந்த அறிவிப்பும் உருவாக்கப்படாத பாதுகாப்பு கட்டுப்பாடு." },
  { term: "Section 79(3)(b) Notice", plain: "Official draft takedown notice under the IT Act asking platforms or registrars to remove unlawful fraudulent sites.", ta: "மோசடி இணையதளத்தை நீக்கக் கோரும் அதிகாரப்பூர்வ வரைவு அறிவிப்பு." },
  { term: "Tamper-Proof Seal (SHA-256)", plain: "A unique digital fingerprint generated for every uploaded file and audit log entry so courts can verify integrity.", ta: "கோப்புகள் மாற்றப்படவில்லை என்பதை உறுதிப்படுத்தும் டிஜிட்டல் பாதுகாப்பு முத்திரை." },
];

const FAQS = [
  {
    q: "Does Kaval AI Patrol send takedown notices automatically?",
    a: "No. Every AI risk score is strictly decision support. Draft Section 79(3)(b) notices remain locked until an officer reviews the website evidence and explicitly confirms the finding.",
  },
  {
    q: "Does the patrol visit live scam websites directly from my browser?",
    a: "No. All inspection runs inside a passive sandbox simulation — zero live interaction, zero form submission, and zero payment risk.",
  },
  {
    q: "Can I change how websites are scored?",
    a: "Yes. Open Insights → Risk Rules to turn rules on/off or change weights and thresholds. Saving recalculates all records immediately and logs the change in the Audit Log.",
  },
  {
    q: "Where do I change language, text size, or reset the demo?",
    a: "Click the Officer menu pill on the top-right corner of the navbar to switch between English and தமிழ், toggle Normal/Large text, switch Light/Dark mode, open the Audit Log, or reset demo data.",
  },
];

export default function HelpPage() {
  const { startTour } = usePatrolShell();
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
              Learn Kaval AI Patrol in 2 Minutes
            </h2>
            <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)]">
              Built for Cyber Crime Wing officers — no technical background needed. Take the interactive
              6-step guided tour or browse the simple workflow and glossary below.
            </p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Button variant="primary" className="w-full sm:w-auto" icon={<Play className="h-3.5 w-3.5" />} onClick={startTour}>
              Start Guided Tour (6 Steps)
            </Button>
            <Link href="/" className="btn-ghost w-full sm:w-auto">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Overview
            </Link>
          </div>
        </div>
        <div className="grid gap-2 border-t border-[var(--border)] bg-[var(--surface-inset)] px-4 py-3 text-xs sm:grid-cols-3 sm:px-6">
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--ok)]" />
            <span><strong className="text-[var(--text-primary)]">Passive Sandbox:</strong> Safe inspection only</span>
          </div>
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <BookOpen className="h-4 w-4 shrink-0 text-[var(--info)]" />
            <span><strong className="text-[var(--text-primary)]">Explainable Scores:</strong> Every flag shows why</span>
          </div>
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span><strong className="text-[var(--text-primary)]">Officer-Gated:</strong> No auto-takedowns</span>
          </div>
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">Step-by-Step Patrolling Guide</span>
          <span className="text-[11px] text-[var(--text-muted)]">Click any card to jump directly to that screen</span>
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
                  <Link href={card.href} className="btn-ghost w-full !min-h-8 !py-1.5 !text-xs">
                    {card.cta}
                  </Link>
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
          <SearchInput value={query} onChange={setQuery} placeholder="Search a term (e.g., NCRP, 79(3)(b), SHA-256)..." aria-label="Search glossary" />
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
