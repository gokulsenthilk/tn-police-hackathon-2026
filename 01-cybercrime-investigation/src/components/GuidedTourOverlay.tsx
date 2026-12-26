"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Compass, X } from "lucide-react";
import { Button } from "@/components/ui";

export interface TourStep {
  id: string;
  title: string;
  titleTa: string;
  description: string;
  tipTa: string;
  targetSelector?: string;
  tab: "DASHBOARD" | "CHAT" | "EVIDENCE" | "FINANCIAL" | "COWORK" | "REPORT" | "AUDIT";
}

export const GUIDED_TOUR_STEPS: TourStep[] = [
  {
    id: "dashboard",
    title: "Welcome to All Cases",
    titleTa: "அனைத்து வழக்குகள் பலகை",
    description:
      "Start here to see every active cybercrime case, reported fraud totals, and pending bank replies. Click any case to open it, or upload an NCRP Excel file to add a new case.",
    tipTa: "எந்த வழக்கையும் திறக்க கிளிக் செய்யவும் அல்லது புதிய NCRP எக்செல் கோப்பை பதிவேற்றவும்.",
    tab: "DASHBOARD",
    targetSelector: '[data-tour="primary-nav"]',
  },
  {
    id: "sidebar",
    title: "Quick Case Switcher",
    titleTa: "வழக்குகளை எளிதாக மாற்ற",
    description:
      "Use the left sidebar anytime to jump between cases or create a new case. On mobile phones, tap the menu button at the top-left to open your case list.",
    tipTa: "இடது பட்டியலில் இருந்து எந்த வழக்கிற்கும் உடனே செல்லலாம்.",
    tab: "DASHBOARD",
    targetSelector: '[data-tour="cases-sidebar"]',
  },
  {
    id: "chat",
    title: "Ask AI in English or தமிழ்",
    titleTa: "ஆங்கிலம் அல்லது தமிழில் AI-யிடம் கேட்கவும்",
    description:
      "Ask plain questions like 'Where did the money go?' or click one of the ready-made starter questions. Every answer includes clickable blue Proof tags showing the exact source row.",
    tipTa: "நீல நிற ஆதார இணைப்பை கிளிக் செய்தால் அசல் கோப்பு வரியை உடனே பார்க்கலாம்.",
    tab: "CHAT",
    targetSelector: '[data-tour="primary-nav"]',
  },
  {
    id: "evidence",
    title: "Case Files (Read-Only & Safe)",
    titleTa: "வழக்கு கோப்புகள்",
    description:
      "Upload bank statements, call records, NCRP sheets, or scanned PDFs here. Original files are never altered and receive an automatic tamper-proof seal.",
    tipTa: "அசல் கோப்புகள் ஒருபோதும் மாற்றப்படாது — பாதுகாப்பாகப் படிக்கப்படும்.",
    tab: "EVIDENCE",
    targetSelector: '[data-tour="primary-nav"]',
  },
  {
    id: "investigate",
    title: "Investigate: Money, Crypto, Calls & Map",
    titleTa: "விசாரணை கருவிகள்",
    description:
      "Under Investigate, switch cleanly between Money Trail, Crypto, Phone & Calls, and Links & Timeline. Click any bank account or wallet to inspect its transactions.",
    tipTa: "பணப் பாதை, கிரிப்டோ, அழைப்பு பதிவுகள் மற்றும் தொடர்பு வரைபடத்தை இங்கே பார்க்கலாம்.",
    tab: "FINANCIAL",
    targetSelector: '[data-tour="sub-nav"]',
  },
  {
    id: "notices",
    title: "Notices & 18-Section Court Report",
    titleTa: "அறிவிப்புகள் & நீதிமன்ற அறிக்கை",
    description:
      "Open Notices & Report to approve next steps, draft Section 94/106 BNSS bank/telecom notices, and download a court-ready Word (.docx) or PDF report.",
    tipTa: "வரைவு அறிவிப்புகளையும் 18 பகுதி நீதிமன்ற அறிக்கையையும் இங்கே பதிவிறக்கலாம்.",
    tab: "COWORK",
    targetSelector: '[data-tour="sub-nav"]',
  },
  {
    id: "account",
    title: "Account Menu, Audit & Help",
    titleTa: "அதிகாரி மெனு, தணிக்கை & உதவி",
    description:
      "Use the Officer menu on the top-right to switch between Officer and Admin roles, open the system-wide Audit Log, change Light/Dark mode, lock your screen, or sign out. Click Help (?) anytime for this tour and glossary.",
    tipTa: "வலது மேல் மெனுவில் தணிக்கை பதிவு, திரை பூட்டு, மற்றும் உதவி வழிகாட்டியை அணுகலாம்.",
    tab: "DASHBOARD",
    targetSelector: '[data-tour="right-controls"]',
  },
];

interface Props {
  stepIndex: number;
  onChangeStep: (nextIndex: number) => void;
  onClose: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export default function GuidedTourOverlay({
  stepIndex,
  onChangeStep,
  onClose,
}: Props) {
  const step = GUIDED_TOUR_STEPS[stepIndex] || GUIDED_TOUR_STEPS[0];
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === GUIDED_TOUR_STEPS.length - 1;

  useEffect(() => {
    const measure = () => {
      if (!step.targetSelector) {
        setRect(null);
        return;
      }
      const el = document.querySelector(step.targetSelector);
      if (!el) {
        setRect(null);
        return;
      }
      const box = el.getBoundingClientRect();
      if (box.width < 8 || box.height < 8 || box.right < 0 || box.left > window.innerWidth) {
        setRect(null);
        return;
      }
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

  const progressPct = ((stepIndex + 1) / GUIDED_TOUR_STEPS.length) * 100;

  return createPortal(
    <div className="fixed inset-0 z-[90] pointer-events-auto">
      {/* Subtle backdrop */}
      <div
        className="fixed inset-0 bg-[var(--overlay)]/75 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Highlight ring around target element when visible */}
      {rect && (
        <div
          className="pointer-events-none fixed z-[91] rounded-xl border-2 border-[var(--accent)] shadow-[0_0_0_4px_var(--accent-soft)] transition-all duration-200"
          style={{
            top: `${rect.top}px`,
            left: `${rect.left}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
          }}
        />
      )}

      {/* Floating Tour Card (docked cleanly at bottom-center / bottom-right, always readable on mobile & desktop) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="guided-tour-title"
        className="k-panel fixed bottom-4 left-4 right-4 z-[92] mx-auto w-auto max-w-md overflow-hidden rounded-2xl shadow-2xl sm:bottom-6 sm:left-auto sm:right-6 sm:mx-0 sm:w-[27rem]"
      >
        {/* Progress bar */}
        <div className="h-1 w-full bg-[var(--surface-inset)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[var(--accent)]">
              <Compass className="h-3.5 w-3.5 shrink-0" />
              <span>
                Guided Tour · Step {stepIndex + 1} of {GUIDED_TOUR_STEPS.length}
              </span>
            </div>
            <h3 id="guided-tour-title" className="mt-1 text-sm font-bold text-[var(--text-primary)]">
              {step.title}
            </h3>
            <div lang="ta" className="font-ta text-[11px] text-[var(--text-muted)]">
              {step.titleTa}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
            aria-label="Close guided tour"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 px-4 py-3.5 text-xs leading-relaxed">
          <p className="text-[13px] text-[var(--text-primary)]">{step.description}</p>
          <p
            lang="ta"
            className="font-ta rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] px-3 py-2 text-[11.5px] text-[var(--text-secondary)]"
          >
            {step.tipTa}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-inset)] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Skip tour
          </button>
          <div className="flex items-center gap-2">
            {!isFirst && (
              <Button
                size="sm"
                variant="outline"
                icon={<ArrowLeft className="h-3.5 w-3.5" />}
                onClick={() => onChangeStep(stepIndex - 1)}
              >
                Back
              </Button>
            )}
            {isLast ? (
              <Button
                size="sm"
                variant="primary"
                icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                onClick={onClose}
              >
                Finish Tour
              </Button>
            ) : (
              <Button
                size="sm"
                variant="primary"
                onClick={() => onChangeStep(stepIndex + 1)}
              >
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
