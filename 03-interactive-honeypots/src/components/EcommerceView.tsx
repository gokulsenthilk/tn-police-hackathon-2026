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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-emerald-400" />
            Agent 2 — Adaptive E-Commerce Interaction Runner
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Dynamically inspects two differently structured authorised test storefronts to extract
            payment rails, QR payloads, and off-platform support handles without making payments or
            submitting real PII.
          </p>
        </div>
        <button
          onClick={() => handleRun("both")}
          disabled={runningStore !== null}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 px-4 py-2 text-xs font-bold text-white"
        >
          {runningStore === "both" ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4" />
          )}
          Run Adaptive Agent 2 on Both Test Stores
        </button>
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
            className="rounded-xl border border-slate-800 bg-[#0c1425] p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/40 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  Authorised Built-In Test Store
                </span>
                <span className="font-mono-code text-[11px] text-cyan-300">{store.path}</span>
              </div>
              <h2 className="text-base font-bold text-white">{store.name}</h2>
              <div className="text-[11px] font-medium text-amber-300">{store.layout}</div>
              <p className="text-xs text-slate-400 leading-relaxed">{store.desc}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800">
              <button
                onClick={() => handleRun(store.id)}
                disabled={runningStore !== null}
                className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-slate-950"
              >
                {runningStore === store.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                Inspect with Agent 2
              </button>
              <Link
                href={store.path}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200"
              >
                Open Live Storefront <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Inspection Results */}
      {ecommerceRuns.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-8 text-center text-xs text-slate-400">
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
              className="rounded-xl border border-emerald-500/35 bg-[#0c1425] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white">{run.storeName}</h3>
                    <span className="rounded-full bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 text-[10px] font-semibold">
                      {run.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    URL: <span className="font-mono-code text-cyan-300">{run.storeUrl}</span> ·
                    Detected Layout: <span className="text-amber-300">{run.layoutType}</span>
                  </div>
                </div>
                <div className="text-right text-[11px] font-mono-code text-slate-400">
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
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Adaptive Execution Trace
                  </div>
                  {run.steps.map((st) => (
                    <div
                      key={st.stepNumber}
                      className="rounded-lg bg-slate-900/80 border border-slate-800 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-amber-300">
                          Step {st.stepNumber} · {st.phase}
                        </span>
                        <span className="text-[10px] font-mono-code text-slate-500">
                          {st.selectorOrMechanism}
                        </span>
                      </div>
                      <div className="text-slate-200">{st.action}</div>
                      <div className="text-emerald-300/90 text-[11px] flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{st.finding}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Extracted Indicators */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Passively Extracted Indicators ({run.extractedIndicators.length})
                  </div>
                  <div className="space-y-2 max-h-[360px] overflow-y-auto">
                    {run.extractedIndicators.map((ind) => (
                      <div
                        key={ind.id}
                        className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5 text-xs flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <span className="uppercase text-[10px] font-bold text-cyan-300 bg-cyan-500/15 px-1.5 py-0.5 rounded mr-2">
                            {ind.type}
                          </span>
                          <span className="font-mono-code text-white break-all">{ind.value}</span>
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
