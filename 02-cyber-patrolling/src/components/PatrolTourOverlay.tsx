"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, X } from "lucide-react";
import { Button } from "@/components/ui";

export interface PatrolTourStep {
  id: string;
  title: string;
  titleTa: string;
  description: string;
  tipTa: string;
  href: string;
  targetSelector?: string;
}

export const PATROL_TOUR_STEPS: PatrolTourStep[] = [
  {
    id: "overview",
    title: "Welcome to Kaval AI Patrol",
    titleTa: "காவல் AI ரோந்து முகப்பு",
    description:
      "Start here to see today's cyber patrolling summary — total complaints loaded, suspicious websites scored, critical alerts, and draft notices ready for review.",
    tipTa: "இன்றைய சைபர் ரோந்து சுருக்கம் மற்றும் முக்கிய எச்சரிக்கைகளை இங்கே பார்க்கலாம்.",
    href: "/",
    targetSelector: '[data-tour="primary-nav"]',
  },
  {
    id: "intake",
    title: "Step 1: Upload NCRP Complaints",
    titleTa: "படி 1: NCRP புகார் கோப்பு பதிவேற்றம்",
    description:
      "Load the ready-made Tamil Nadu sample batch or drag-and-drop your daily NCRP CSV/Excel file. Every file gets an automatic tamper-proof seal and rejected rows are listed with clear reasons.",
    tipTa: "NCRP எக்செல் அல்லது CSV கோப்பை இங்கே பதிவேற்றலாம் — அசல் கோப்பு மாற்றப்படாது.",
    href: "/intake",
    targetSelector: '[data-tour="primary-nav"]',
  },
  {
    id: "patrol",
    title: "Step 2: Run AI Patrol Agents",
    titleTa: "படி 2: AI ரோந்து முகவர்களை இயக்கவும்",
    description:
      "Click Run Agentic Patrol to watch 6 specialist agents extract website links, check payment red flags, inspect pages safely in an offline sandbox, and score fraud risk automatically.",
    tipTa: "6 AI முகவர்கள் இணைந்து மோசடி இணையதளங்களை பாதுகாப்பாக ஆய்வு செய்யும்.",
    href: "/patrol",
    targetSelector: '[data-tour="primary-nav"]',
  },
  {
    id: "queue",
    title: "Step 3: Verify & Draft Section 79(3)(b) Notices",
    titleTa: "படி 3: சரிபார்த்து வரைவு அறிவிப்பு உருவாக்கவும்",
    description:
      "Review websites sorted from highest risk to lowest. Click any website to confirm or reject AI findings — once an officer verifies it, the draft takedown notice unlocks.",
    tipTa: "அதிகாரி சரிபார்த்த பிறகே வரைவு அறிவிப்பு தயாராகும் — தானாக எதுவும் அனுப்பப்படாது.",
    href: "/queue",
    targetSelector: '[data-tour="primary-nav"]',
  },
  {
    id: "insights",
    title: "Insights: Links, Re-Checks & Risk Rules",
    titleTa: "பகுப்பாய்வு: தொடர்புகள், மறுஆய்வு & விதிகள்",
    description:
      "Under Insights, switch between Website Links (shared servers/UPIs), Re-Checks (live monitoring alerts), and Risk Rules (adjust scoring weights anytime).",
    tipTa: "ஒரே கும்பலின் இணையதள தொடர்புகள் மற்றும் கண்காணிப்பு எச்சரிக்கைகளை இங்கே பார்க்கலாம்.",
    href: "/graph",
    targetSelector: '[data-tour="sub-nav"]',
  },
  {
    id: "account",
    title: "Officer Menu, Audit Log & Help",
    titleTa: "அதிகாரி மெனு, தணிக்கை & உதவி",
    description:
      "Use the top-right Officer menu to open the tamper-proof Audit Log, switch English/தமிழ் language, enlarge text size, toggle Light/Dark mode, or reset demo data. Click Help (?) anytime.",
    tipTa: "வலது மேல் மெனுவில் தமிழ் மொழி, பெரிய எழுத்து, தணிக்கை பதிவு மற்றும் உதவியை அணுகலாம்.",
    href: "/",
    targetSelector: '[data-tour="right-controls"]',
  },
];

interface Props {
  stepIndex: number;
  onChangeStep: (nextIndex: number) => void;
  onClose: () => void;
}

export default function PatrolTourOverlay({
  stepIndex,
  onChangeStep,
  onClose,
}: Props) {
  const step = PATROL_TOUR_STEPS[stepIndex] || PATROL_TOUR_STEPS[0];
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === PATROL_TOUR_STEPS.length - 1;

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
    const timer = setTimeout(measure, 160);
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

  const progressPct = ((stepIndex + 1) / PATROL_TOUR_STEPS.length) * 100;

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
        aria-labelledby="patrol-tour-title"
        className="k-panel fixed bottom-4 left-4 right-4 z-[92] mx-auto w-auto max-w-md overflow-hidden rounded-2xl shadow-2xl sm:bottom-6 sm:left-auto sm:right-6 sm:mx-0 sm:w-[27rem]"
      >
        <div className="h-1 w-full bg-[var(--surface-inset)]">
          <div className="h-full bg-[var(--accent)] transition-all duration-200" style={{ width: `${progressPct}%` }} />
        </div>
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[var(--accent)]">
              <Compass className="h-3.5 w-3.5 shrink-0" />
              <span>Guided Tour · Step {stepIndex + 1} of {PATROL_TOUR_STEPS.length}</span>
            </div>
            <h3 id="patrol-tour-title" className="mt-1 text-sm font-bold text-[var(--text-primary)]">{step.title}</h3>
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
