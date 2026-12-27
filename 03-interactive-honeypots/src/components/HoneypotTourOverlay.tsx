"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, X } from "lucide-react";
import { Button } from "@/components/ui";
import { NavTab } from "./Sidebar";

export interface HoneypotTourStep {
  id: string;
  title: string;
  titleTa: string;
  description: string;
  tipTa: string;
  tab: NavTab;
  targetSelector?: string;
}

export const HONEYPOT_TOUR_STEPS: HoneypotTourStep[] = [
  {
    id: "overview",
    title: "Welcome to Kaval AI Honeypot",
    titleTa: "காவல் AI ஹனிபாட் முகப்பு",
    description:
      "Start here to see active honeypot chats, extracted payment leads, cross-platform scammer links, and alerts needing officer attention.",
    tipTa: "நேரடி உரையாடல்கள், ஆதாரங்கள் மற்றும் எச்சரிக்கைகளின் சுருக்கத்தை இங்கே பார்க்கலாம்.",
    tab: "overview",
    targetSelector: '[data-tour="primary-nav"]',
  },
  {
    id: "chats",
    title: "Step 1: Live Honeypot Chats & Officer Takeover",
    titleTa: "படி 1: நேரடி உரையாடல் & அதிகாரி கட்டுப்பாடு",
    description:
      "Watch AI victim personas engage scammers safely across Telegram, WhatsApp, and Instagram to uncover UPI/bank/crypto details. If an OTP or remote app is requested, safety Auto-Pause triggers immediately so an officer can take over.",
    tipTa: "OTP அல்லது AnyDesk கேட்டால் உடனே தானாக நிறுத்தப்படும் — அதிகாரி நேரடியாகப் பதிலளிக்கலாம்.",
    tab: "conversations",
    targetSelector: '[data-tour="primary-nav"]',
  },
  {
    id: "stores",
    title: "Step 2: Fake Store Inspector (Zero Payment)",
    titleTa: "படி 2: போலி இணைய கடை ஆய்வு",
    description:
      "Run the adaptive store inspector on built-in test storefronts to extract UPI IDs, bank accounts, QR details, and WhatsApp/Telegram support links safely with zero payments.",
    tipTa: "பணம் செலுத்தாமல் போலி கடைகளின் வங்கி மற்றும் UPI விவரங்களை பாதுகாப்பாகப் பெறலாம்.",
    tab: "ecommerce",
    targetSelector: '[data-tour="primary-nav"]',
  },
  {
    id: "links",
    title: "Step 3: Review Shared Links Across Platforms",
    titleTa: "படி 3: தளங்களுக்கு இடையேயான தொடர்புகள்",
    description:
      "Under Links & Suspects, review how scammers reuse the same UPI ID, phone number, or bank account across Telegram, WhatsApp, Instagram, and fake stores. Officers approve or reject every link.",
    tipTa: "ஒரே UPI அல்லது தொலைபேசி எண் பல தளங்களில் பயன்படுவதை இங்கே சரிபார்க்கலாம்.",
    tab: "correlation",
    targetSelector: '[data-tour="sub-nav"]',
  },
  {
    id: "profiles",
    title: "Step 4: Suspect Profiles & Evidence Export",
    titleTa: "படி 4: சந்தேக நபர் அறிக்கை & பதிவிறக்கம்",
    description:
      "Open Suspect Profiles to review unified dossiers with confidence scores and download tamper-proof SHA-256 hashed HTML, JSON, or CSV evidence bundles.",
    tipTa: "சந்தேக நபர் முழு அறிக்கையை பாதுகாப்பு முத்திரையுடன் பதிவிறக்கலாம்.",
    tab: "profiles",
    targetSelector: '[data-tour="sub-nav"]',
  },
  {
    id: "account",
    title: "Officer Menu, Audit Log & Help",
    titleTa: "அதிகாரி மெனு, தணிக்கை & உதவி",
    description:
      "Use the top-right Officer menu to view the tamper-proof Audit Log, switch English/தமிழ் language, enlarge text size, or toggle Light/Dark mode. Click Help (?) anytime for this tour and glossary.",
    tipTa: "வலது மேல் மெனுவில் தமிழ் மொழி, பெரிய எழுத்து, தணிக்கை பதிவு மற்றும் உதவியை அணுகலாம்.",
    tab: "overview",
    targetSelector: '[data-tour="right-controls"]',
  },
];

interface Props {
  stepIndex: number;
  onChangeStep: (nextIndex: number) => void;
  onClose: () => void;
}

export default function HoneypotTourOverlay({
  stepIndex,
  onChangeStep,
  onClose,
}: Props) {
  const step = HONEYPOT_TOUR_STEPS[stepIndex] || HONEYPOT_TOUR_STEPS[0];
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === HONEYPOT_TOUR_STEPS.length - 1;

  useEffect(() => {
    const measure = () => {
      if (!step.targetSelector) { setRect(null); return; }
      const el = document.querySelector(step.targetSelector);
      if (!el) { setRect(null); return; }
      const box = el.getBoundingClientRect();
      if (box.width < 8 || box.height < 8) { setRect(null); return; }
      const pad = 6;
      setRect({
        top: Math.max(4, box.top - pad),
        left: Math.max(4, box.left - pad),
        width: Math.min(window.innerWidth - 8, box.width + pad * 2),
        height: Math.min(window.innerHeight - 8, box.height + pad * 2),
      });
    };
    const raf = requestAnimationFrame(measure);
    const timer = setTimeout(measure, 120);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step.targetSelector, stepIndex]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && !isLast) onChangeStep(stepIndex + 1);
      if (e.key === "ArrowLeft" && !isFirst) onChangeStep(stepIndex - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stepIndex, isFirst, isLast, onChangeStep, onClose]);

  if (typeof document === "undefined") return null;

  const progressPct = ((stepIndex + 1) / HONEYPOT_TOUR_STEPS.length) * 100;

  return createPortal(
    <div className="fixed inset-0 z-[90]">
      <div className="fixed inset-0 bg-[var(--overlay)]/75" onClick={onClose} aria-hidden="true" />
      {rect && (
        <div
          className="pointer-events-none fixed z-[91] rounded-xl border-2 border-[var(--accent)] shadow-[0_0_0_4px_var(--accent-soft)] transition-all duration-200"
          style={{ top: `${rect.top}px`, left: `${rect.left}px`, width: `${rect.width}px`, height: `${rect.height}px` }}
        />
      )}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="honeypot-tour-title"
        className="k-panel fixed bottom-4 left-4 right-4 z-[92] mx-auto w-auto max-w-md overflow-hidden rounded-2xl shadow-2xl sm:bottom-6 sm:left-auto sm:right-6 sm:mx-0 sm:w-[27rem]"
      >
        <div className="h-1 w-full bg-[var(--surface-inset)]">
          <div className="h-full bg-[var(--accent)] transition-all duration-200" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[var(--accent)]">
              <Compass className="h-3.5 w-3.5 shrink-0" />
              <span>Guided Tour · Step {stepIndex + 1} of {HONEYPOT_TOUR_STEPS.length}</span>
            </div>
            <h3 id="honeypot-tour-title" className="mt-1 text-sm font-bold text-[var(--text-primary)]">{step.title}</h3>
            <div lang="ta" className="font-ta text-[11px] text-[var(--text-muted)]">{step.titleTa}</div>
          </div>
          <button type="button" onClick={onClose} className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]" aria-label="Close guided tour">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-2.5 px-4 py-3.5 text-xs leading-relaxed">
          <p className="text-[13px] text-[var(--text-primary)]">{step.description}</p>
          <p lang="ta" className="font-ta rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] px-3 py-2 text-[11.5px] text-[var(--text-secondary)]">{step.tipTa}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-inset)] px-4 py-3">
          <button type="button" onClick={onClose} className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]">Skip tour</button>
          <div className="flex items-center gap-2">
            {!isFirst && (
              <Button size="sm" variant="outline" icon={<ArrowLeft className="h-3.5 w-3.5" />} onClick={() => onChangeStep(stepIndex - 1)}>
                Back
              </Button>
            )}
            {isLast ? (
              <Button size="sm" variant="primary" icon={<CheckCircle2 className="h-3.5 w-3.5" />} onClick={onClose}>
                Finish Tour
              </Button>
            ) : (
              <Button size="sm" variant="primary" onClick={() => onChangeStep(stepIndex + 1)}>
                <span>Next</span>
                <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
