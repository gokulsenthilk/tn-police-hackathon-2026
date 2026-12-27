"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Play,
  ShieldCheck,
} from "lucide-react";
import { formatIstTime } from "@/lib/crypto";
import { useAppState } from "@/lib/store";
import { Button } from "@/components/ui";

export function EcommerceView() {
  const { ecommerceRuns, runEcommerceInspection } = useAppState();
  const [runningStore, setRunningStore] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRun = async (storeId: "store-a" | "store-b" | "both") => {
    setError(null);
    setRunningStore(storeId);
    try {
      if (storeId === "both") {
        await runEcommerceInspection("store-a");
        await runEcommerceInspection("store-b");
      } else {
        await runEcommerceInspection(storeId);
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setRunningStore(null);
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      <div className="k-panel flex flex-col gap-4 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5">
        <div className="min-w-0 flex-1">
          <div className="k-section-eyebrow flex-wrap">
            <Globe className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Fake Store Inspector (Zero Payment)</span>
            <span className="text-[var(--border-strong)]">·</span>
            <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
              போலி இணைய கடை ஆய்வு
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            Safely inspects two differently structured test storefronts to extract UPI IDs, bank accounts, QR codes, and WhatsApp/Telegram handles without making any payments or submitting personal data.
          </p>
        </div>
        <Button
          variant="primary"
          className="w-full sm:w-auto"
          disabled={runningStore !== null}
          loading={runningStore === "both"}
          icon={<Play className="w-4 h-4" />}
          onClick={() => handleRun("both")}
        >
          Inspect Both Test Stores
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Two Built-in Test Storefront Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[
          {
            id: "store-a" as const,
            name: "Chennai Electronics Mega Deal",
            path: "/test-stores/store-a",
            layout: "Classic Multi-Step Catalog → Cart → UPI/Bank Checkout + Seller Enquiry Form",
            desc: "Simulates a fake customs-clearance electronics site with a 3-step cart flow, UPI/IMPS settlement block, and embedded seller support form.",
          },
          {
            id: "store-b" as const,
            name: "TN Flash Luxury Watches",
            path: "/test-stores/store-b",
            layout: "Single-Page Urgency Countdown + Instant QR Modal + WhatsApp/Telegram Desk",
            desc: "Completely different single-page DOM structure with countdown timer, direct QR modal, floating WhatsApp desk, and Telegram VIP link.",
          },
        ].map((store) => (
          <div
            key={store.id}
            className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  Authorised Built-In Test Store
                </span>
                <span className="break-anywhere font-mono-code text-[11px] text-cyan-300">{store.path}</span>
              </div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">{store.name}</h2>
              <div className="text-[11px] font-medium text-amber-300">{store.layout}</div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{store.desc}</p>
            </div>
            <div className="flex flex-col gap-2.5 border-t border-[var(--border)] pt-2 sm:flex-row sm:flex-wrap sm:items-center">
              <Button
                variant="primary"
                size="sm"
                className="w-full sm:w-auto"
                disabled={runningStore !== null}
                loading={runningStore === store.id}
                icon={<Play className="w-3.5 h-3.5" />}
                onClick={() => handleRun(store.id)}
              >
                Inspect with Agent 2
              </Button>
              <Link
                href={store.path}
                target="_blank"
                className="ui-btn ui-btn-outline ui-btn-sm w-full sm:w-auto"
              >
                Open Live Storefront <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Inspection Results */}
      {ecommerceRuns.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/40 p-8 text-center text-xs text-[var(--text-secondary)]">
          Click <strong>&ldquo;Run Adaptive Agent 2 on Both Test Stores&rdquo;</strong> above to watch
          Agent 2 dynamically discover each store&apos;s DOM layout, detect communication widgets,
          passively extract UPI/bank/QR/phone indicators, and feed them into the Cross-Platform
          Correlation Graph.
        </div>
      ) : (
        <div className="space-y-5">
          {ecommerceRuns.map((run) => (
            <section
              key={run.id}
              className="min-w-0 space-y-4 rounded-xl border border-emerald-500/35 bg-[var(--surface)] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[var(--text-primary)]">{run.storeName}</h3>
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                      {run.status}
                    </span>
                  </div>
                  <div className="mt-0.5 break-anywhere text-xs text-[var(--text-secondary)]">
                    URL: <span className="font-mono-code text-cyan-300">{run.storeUrl}</span> ·
                    Detected Layout: <span className="text-amber-300">{run.layoutType}</span>
                  </div>
                </div>
                <div className="break-anywhere text-left text-[11px] font-mono-code text-[var(--text-secondary)] sm:text-right">
                  <div>Completed: {formatIstTime(run.completedAt)}</div>
                  <div>Snapshot SHA: {run.pageSnapshotHash.slice(0, 20)}...</div>
                </div>
              </div>

              {/* Safety Guard Badges */}
              <div className="flex flex-wrap gap-2 text-[11px]">
                {[
                  "Zero Payment Executed",
                  "Zero Real PII Submitted",
                  "No CAPTCHA / Auth Bypass",
                  "Passive DOM Extraction Only",
                ].map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-950/50 border border-emerald-500/30 px-2.5 py-1 text-emerald-300"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" /> {badge}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Step-by-step trace */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Adaptive Execution Trace
                  </div>
                  {run.steps.map((st) => (
                    <div
                      key={st.stepNumber}
                      className="rounded-lg bg-[var(--surface-inset)] border border-[var(--border)] p-3 text-xs space-y-1"
                    >
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <span className="font-semibold text-amber-300">
                          Step {st.stepNumber} · {st.phase}
                        </span>
                        <span className="break-anywhere text-[10px] font-mono-code text-[var(--text-muted)]">
                          {st.selectorOrMechanism}
                        </span>
                      </div>
                      <div className="text-[var(--text-primary)]">{st.action}</div>
                      <div className="text-emerald-300/90 text-[11px] flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{st.finding}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Extracted Indicators */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Passively Extracted Indicators ({run.extractedIndicators.length})
                  </div>
                  <div className="space-y-2 max-h-[360px] overflow-y-auto">
                    {run.extractedIndicators.map((ind) => (
                      <div
                        key={ind.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="uppercase text-[10px] font-bold text-cyan-300 bg-cyan-500/15 px-1.5 py-0.5 rounded mr-2">
                            {ind.type}
                          </span>
                          <span className="font-mono-code text-[var(--text-primary)] break-all">{ind.value}</span>
                        </div>
                        <span className="text-[10px] font-mono-code text-emerald-400 shrink-0">
                          {(ind.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
