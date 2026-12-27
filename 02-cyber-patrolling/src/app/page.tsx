"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Play,
  Radar,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { EmptyState, Panel, RiskBadge, ScoreMeter, usePatrolShell } from "@/components/AppShell";
import { Button } from "@/components/ui";
import { apiFetch, detailHref } from "@/lib/client-api";

interface Summary {
  batch: { filename: string; acceptedCount: number; fileSha256: string } | null;
  indicatorCount: number;
  recordCount: number;
  pendingVerification: number;
  criticalCount: number;
  highCount: number;
  notices: number;
  alerts: number;
  patrolCompletedAt: string | null;
}
type Row = {
  id: string;
  domain: string;
  risk: { riskLevel: string; riskScore: number; fraudType: string };
  review: { verification: string };
};

export default function CommandPage() {
  const { uiLang, startTour } = usePatrolShell();
  const isTa = uiLang === "ta";
  const [summary, setSummary] = useState<Summary | null>(null);
  const [records, setRecords] = useState<Row[]>([]);
  const [showQuickStart, setShowQuickStart] = useState(true);
  const [showExtraKpis, setShowExtraKpis] = useState(false);

  useEffect(() => {
    void Promise.all([
      apiFetch("/api/state").then((r) => r.json()),
      apiFetch("/api/queue").then((r) => r.json()),
    ]).then(([s, q]) => {
      setSummary(s);
      setRecords((q.records ?? []).slice(0, 6));
    });
  }, []);

  const started = (summary?.recordCount ?? 0) > 0 || !!summary?.batch;

  return (
    <div className="min-w-0 space-y-4">
      {/* Main Command Overview Panel + Hairline KPI Strip (Matches 01-cybercrime-investigation) */}
      <div className="k-panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 px-4 py-4 sm:px-5">
          <div className="min-w-0 flex-1">
            <div className="k-section-eyebrow flex-wrap">
              <Radar className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{isTa ? "சைபர் ரோந்து பலகை" : "Cyber Patrolling Dashboard"}</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang={isTa ? "en" : "ta"} className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                {isTa ? "Cyber Patrolling Dashboard" : "சைபர் ரோந்து பலகை"}
              </span>
            </div>
            <p className="mt-2 max-w-3xl text-xs leading-relaxed text-[var(--text-secondary)]">
              Upload daily NCRP complaints, let 6 specialist AI agents safely inspect and score suspicious websites, and keep every takedown notice draft behind mandatory officer verification.
            </p>
          </div>
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
            <Link href="/intake" className="btn-primary w-full sm:w-auto">
              <Upload className="h-3.5 w-3.5" />
              {isTa ? "NCRP பதிவேற்று" : "Upload NCRP Batch"}
            </Link>
            <Link href="/patrol" className="btn-ghost w-full sm:w-auto">
              <Radar className="h-3.5 w-3.5" />
              {isTa ? "ரோந்து இயக்கு" : "Run AI Patrol"}
            </Link>
          </div>
        </div>

        {/* 4 Headline KPIs */}
        <div className="k-kpi-strip">
          <div className="k-kpi-cell">
            <div className="k-kpi-label">{isTa ? "புகார்கள்" : "Complaints Loaded"}</div>
            <div className="k-kpi-value text-[var(--info)]">{summary?.batch?.acceptedCount ?? 0}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">{isTa ? "ஆய்வு செய்த தளங்கள்" : "Websites Scored"}</div>
            <div className="k-kpi-value">{summary?.recordCount ?? 0}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">{isTa ? "அதிக ஆபத்து" : "Critical / High Risk"}</div>
            <div className="k-kpi-value text-[var(--crit)]">
              {summary?.criticalCount ?? 0} / {summary?.highCount ?? 0}
            </div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">{isTa ? "அதிகாரி சரிபார்ப்பு" : "Pending Officer Review"}</div>
            <div className="k-kpi-value text-[var(--warn)]">{summary?.pendingVerification ?? 0}</div>
          </div>
        </div>

        {/* Optional Detailed KPIs */}
        {showExtraKpis && (
          <div className="grid grid-cols-2 border-t border-[var(--border)] bg-[var(--surface)] sm:grid-cols-4">
            <div className="border-b border-r border-[var(--border)] px-4 py-3 sm:border-b-0">
              <div className="k-kpi-label">Extracted Leads</div>
              <div className="mt-1 font-mono text-sm font-bold">{summary?.indicatorCount ?? 0}</div>
            </div>
            <div className="border-b border-r border-[var(--border)] px-4 py-3 sm:border-b-0">
              <div className="k-kpi-label">Draft Notices</div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--ok)]">{summary?.notices ?? 0}</div>
            </div>
            <div className="border-r border-[var(--border)] px-4 py-3">
              <div className="k-kpi-label">Monitoring Alerts</div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--warn)]">{summary?.alerts ?? 0}</div>
            </div>
            <div className="px-4 py-3">
              <div className="k-kpi-label">Active Batch</div>
              <div className="mt-1 truncate font-mono text-xs font-semibold text-[var(--text-secondary)]">
                {summary?.batch?.filename ?? "No batch loaded"}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] px-4 py-2 text-[11px] text-[var(--text-muted)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="k-badge k-badge-ok">
              <ShieldCheck className="h-3 w-3" /> Passive Sandbox Only
            </span>
            <span className="k-badge">100% Officer-Gated</span>
          </div>
          <Button
            size="sm"
            variant="ghost"
            icon={showExtraKpis ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            onClick={() => setShowExtraKpis((v) => !v)}
          >
            {showExtraKpis ? "Hide extra metrics" : "Show more metrics"}
          </Button>
        </div>
      </div>

      {/* Dismissible 3-Step Quick Start Guide (Matches 01-cybercrime-investigation) */}
      {showQuickStart && (
        <div className="k-panel overflow-hidden">
          <div className="flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span>How cyber patrolling works in 3 simple steps</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="outline" icon={<Play className="h-3 w-3" />} onClick={startTour}>
                Guided Tour
              </Button>
              <button
                type="button"
                onClick={() => setShowQuickStart(false)}
                className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                aria-label="Hide guide"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="grid gap-2 border-t border-[var(--border)] bg-[var(--surface-inset)] p-3 sm:grid-cols-3 sm:gap-3 sm:px-5 sm:py-3.5">
            <Link href="/intake" className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs transition hover:border-[var(--accent)]">
              <div className="font-bold text-[var(--accent)]">
                {started ? "✓ " : ""}1. Upload NCRP Batch
              </div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Load the Tamil Nadu demo batch or upload your daily NCRP CSV/Excel file with automatic seal verification.
              </p>
            </Link>
            <Link href="/patrol" className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs transition hover:border-[var(--accent)]">
              <div className="font-bold text-[var(--accent)]">2. Run AI Patrol Agents</div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Watch 6 specialist agents extract links, check 16 payment red flags, and rank fraudulent websites.
              </p>
            </Link>
            <Link href="/queue" className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs transition hover:border-[var(--accent)]">
              <div className="font-bold text-[var(--accent)]">3. Verify &amp; Draft Notices</div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Review highest-risk sites first and confirm findings to unlock Section 79(3)(b) takedown drafts.
              </p>
            </Link>
          </div>
        </div>
      )}

      {/* Highest-Risk Review Queue */}
      <Panel
        title="Highest-Risk Websites Awaiting Review"
        subtitle="Top scored websites sorted by risk score. Click any website to inspect evidence and confirm findings."
        action={
          <Link href="/queue" className="btn-ghost !min-h-8 !px-3 !py-1 !text-xs">
            <ClipboardList className="h-3.5 w-3.5" /> View Full Queue
          </Link>
        }
      >
        {records.length === 0 ? (
          <EmptyState
            title="No websites scored yet"
            text="Load the synthetic NCRP batch, then run the AI patrol to see high-risk fraudulent websites here."
            action={
              <Link href="/intake" className="btn-primary">
                Load NCRP Batch
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {records.map((r, i) => (
              <li key={r.id}>
                <Link
                  href={detailHref("queue", r.id)}
                  className="group flex flex-wrap items-center gap-3 py-3 transition hover:bg-[var(--surface-hover)] sm:flex-nowrap sm:px-2"
                >
                  <span className="mono w-6 text-center text-xs font-bold text-[var(--text-muted)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-[var(--info)] group-hover:underline">
                      {r.domain}
                    </span>
                    <span className="block truncate text-[11px] text-[var(--text-muted)]">
                      {r.risk.fraudType} · {r.review.verification}
                    </span>
                  </span>
                  <span className="w-full min-w-0 sm:w-28 sm:shrink-0">
                    <ScoreMeter score={r.risk.riskScore} level={r.risk.riskLevel} />
                  </span>
                  <RiskBadge level={r.risk.riskLevel} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
