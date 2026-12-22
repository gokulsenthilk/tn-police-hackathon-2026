"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Clock,
  GitBranch,
  IndianRupee,
  Link2,
  PhoneCall,
} from "lucide-react";
import {
  buildEntityGraph,
  computeCallRankings,
  computeFinancialPatterns,
  computeTimelineAndCorrelations,
  GraphNode,
} from "@/lib/analytics";
import { formatInr } from "@/lib/crypto";
import { Citation, CrossCaseMatch, InvestigationCase } from "@/lib/types";

interface Props {
  activeCase: InvestigationCase;
  crossCaseMatches: CrossCaseMatch[];
  onSelectCitation: (citation: Citation) => void;
}

const NODE_COLORS: Record<GraphNode["kind"], { fill: string; stroke: string; badge: string }> = {
  SUSPECT: { fill: "#1e1b4b", stroke: "#f59e0b", badge: "Suspect / Subscriber" },
  PHONE: { fill: "#0c2d48", stroke: "#38bdf8", badge: "Mobile Number" },
  IMEI: { fill: "#1f2937", stroke: "#a78bfa", badge: "Handset IMEI" },
  IP: { fill: "#1e293b", stroke: "#2dd4bf", badge: "IP Address" },
  BANK: { fill: "#064e3b", stroke: "#34d399", badge: "Bank Account" },
  UPI: { fill: "#3b0764", stroke: "#e879f9", badge: "UPI Handle" },
};

export default function AnalyticsView({
  activeCase,
  crossCaseMatches,
  onSelectCitation,
}: Props) {
  const [windowMinutes, setWindowMinutes] = useState<number>(15);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [subTab, setSubTab] = useState<"GRAPH" | "TIMELINE" | "FINANCIAL">("GRAPH");

  const graph = useMemo(
    () => buildEntityGraph(activeCase, crossCaseMatches),
    [activeCase, crossCaseMatches]
  );
  const rankings = useMemo(() => computeCallRankings(activeCase), [activeCase]);
  const financial = useMemo(() => computeFinancialPatterns(activeCase), [activeCase]);
  const timeline = useMemo(
    () => computeTimelineAndCorrelations(activeCase, windowMinutes),
    [activeCase, windowMinutes]
  );

  const nodeById = useMemo(() => {
    const m = new Map<string, GraphNode>();
    graph.nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [graph.nodes]);

  return (
    <div className="space-y-5">
      {/* Mandatory FR-8.6 Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            <strong>FR-8.6 Judicial Safeguard:</strong> All link-analysis graphs, correlations, and
            financial patterns below are <strong>investigative indicators for IO verification</strong>,
            not conclusions of guilt.
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {(["GRAPH", "TIMELINE", "FINANCIAL"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSubTab(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                subTab === t
                  ? "bg-brass-500 text-navy-950"
                  : "border border-navy-700 bg-navy-900 text-slate-300 hover:border-brass-400/60"
              }`}
            >
              {t === "GRAPH"
                ? "Entity Link Graph"
                : t === "TIMELINE"
                ? `Crime Timeline (${timeline.events.length})`
                : "Financial & Mule Flow"}
            </button>
          ))}
        </div>
      </div>

      {/* SUBTAB 1: ENTITY RELATIONSHIP GRAPH */}
      {subTab === "GRAPH" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-4 lg:col-span-2">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brass-400">
                <GitBranch className="h-4 w-4" />
                Call-Link & Entity Relationship Graph · {activeCase.crimeNumber}
              </div>
              <div className="flex flex-wrap gap-2 text-[10px]">
                {Object.entries(NODE_COLORS).map(([k, v]) => (
                  <span key={k} className="inline-flex items-center gap-1 text-slate-300">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: v.stroke }}
                    />
                    {k}
                  </span>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-navy-800 bg-navy-950">
              <svg viewBox="0 0 1000 500" className="h-[440px] w-full min-w-[780px]">
                {/* Column headers */}
                {[
                  { x: 105, t: "SUBSCRIBERS" },
                  { x: 300, t: "MOBILE NUMBERS" },
                  { x: 500, t: "IMEI & IPDR" },
                  { x: 705, t: "BANK ACCOUNTS" },
                  { x: 895, t: "UPI HANDLES" },
                ].map((c) => (
                  <text
                    key={c.t}
                    x={c.x}
                    y={22}
                    textAnchor="middle"
                    fill="#64748b"
                    fontSize="10"
                    fontWeight="700"
                    letterSpacing="1"
                  >
                    {c.t}
                  </text>
                ))}

                {/* Edges */}
                {graph.edges.map((e, i) => {
                  const from = nodeById.get(e.from);
                  const to = nodeById.get(e.to);
                  if (!from || !to) return null;
                  const midX = (from.x + to.x) / 2;
                  const midY = (from.y + to.y) / 2;
                  return (
                    <g key={`edge-${i}`}>
                      <line
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke="#334155"
                        strokeWidth="1.5"
                      />
                      <rect
                        x={midX - 38}
                        y={midY - 8}
                        width={76}
                        height={15}
                        rx={4}
                        fill="#0a1224"
                        stroke="#1e293b"
                      />
                      <text
                        x={midX}
                        y={midY + 3}
                        textAnchor="middle"
                        fill="#94a3b8"
                        fontSize="8.5"
                      >
                        {e.label.slice(0, 14)}
                      </text>
                    </g>
                  );
                })}

                {/* Nodes */}
                {graph.nodes.map((n) => {
                  const palette = NODE_COLORS[n.kind];
                  const isSel = selectedNode?.id === n.id;
                  return (
                    <g
                      key={n.id}
                      onClick={() => setSelectedNode(n)}
                      className="cursor-pointer"
                    >
                      {n.crossCase && (
                        <rect
                          x={n.x - 84}
                          y={n.y - 26}
                          width={168}
                          height={52}
                          rx={11}
                          fill="none"
                          stroke="#e2b857"
                          strokeWidth="2"
                          strokeDasharray="4 3"
                        />
                      )}
                      <rect
                        x={n.x - 80}
                        y={n.y - 22}
                        width={160}
                        height={44}
                        rx={8}
                        fill={palette.fill}
                        stroke={isSel ? "#ffffff" : palette.stroke}
                        strokeWidth={isSel ? 2.5 : 1.5}
                      />
                      <text
                        x={n.x}
                        y={n.y - 3}
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="10"
                        fontWeight="700"
                      >
                        {n.label.length > 22 ? n.label.slice(0, 20) + "…" : n.label}
                      </text>
                      <text
                        x={n.x}
                        y={n.y + 12}
                        textAnchor="middle"
                        fill="#94a3b8"
                        fontSize="8.5"
                      >
                        {n.crossCase ? "★ CROSS-CASE MATCH" : n.sublabel.slice(0, 24)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Selected Node Inspector + Cross-Case Links */}
          <div className="space-y-4">
            <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-brass-400">
                Entity Profile Inspector (FR-8.1)
              </div>
              {selectedNode ? (
                <div className="mt-3 space-y-2 text-xs">
                  <div className="rounded-lg border border-navy-700 bg-navy-950 p-3">
                    <div className="text-[10px] uppercase text-slate-400">{selectedNode.kind}</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-white">
                      {selectedNode.label}
                    </div>
                    <div className="mt-1 text-slate-400">{selectedNode.sublabel}</div>
                    {selectedNode.crossCase && (
                      <div className="mt-2 inline-flex items-center gap-1 rounded bg-brass-500/20 px-2 py-0.5 text-[11px] font-semibold text-brass-300">
                        <Link2 className="h-3 w-3" /> Shared across multiple TN Police cases
                      </div>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Connected Links:{" "}
                    {
                      graph.edges.filter(
                        (e) => e.from === selectedNode.id || e.to === selectedNode.id
                      ).length
                    }
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-400">
                  Click any node in the graph to inspect its subscriber, telecom, or financial
                  relationships. Dashed gold borders denote entities linked across multiple cases
                  (FR-2.4).
                </p>
              )}
            </div>

            <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyber-400">
                <PhoneCall className="h-4 w-4" />
                Top Contacted Numbers (FR-8.2)
              </div>
              <div className="mt-3 space-y-2">
                {rankings.slice(0, 4).map((r) => (
                  <div
                    key={r.number}
                    className="rounded-lg border border-navy-800 bg-navy-950/70 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-white">{r.number}</span>
                      <span className="rounded bg-cyber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-cyber-300">
                        {r.callCount} calls · {r.totalDurationSec}s
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{r.subscriberName}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                      {r.nightCalls > 0 && (
                        <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-purple-300">
                          {r.nightCalls} night call(s)
                        </span>
                      )}
                      {r.callForwardCount > 0 && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-300">
                          CALL_FWD detected
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectCitation(r.sampleCitation)}
                        className="ml-auto font-mono text-cyber-400 hover:underline"
                      >
                        [{r.sampleCitation.fileName}:{r.sampleCitation.rowNumber}]
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: CHRONOLOGICAL CRIME TIMELINE */}
      {subTab === "TIMELINE" && (
        <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brass-400">
                <Clock className="h-4 w-4" />
                Unified Chronological Crime Timeline (CDR + IPDR + Bank · FR-8.3)
              </div>
              <div className="mt-1 text-xs text-slate-400">
                {timeline.correlatedPairs} bank transaction(s) matched within ±{windowMinutes}{" "}
                minutes of a CDR telecom event.
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">Correlation Window:</span>
              {[15, 30, 60].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWindowMinutes(w)}
                  className={`rounded px-2.5 py-1 font-mono text-xs ${
                    windowMinutes === w
                      ? "bg-cyber-500 text-navy-950 font-bold"
                      : "border border-navy-700 bg-navy-950 text-slate-300"
                  }`}
                >
                  ±{w}m
                </button>
              ))}
            </div>
          </div>

          <div className="relative space-y-3 border-l-2 border-navy-700 pl-5">
            {timeline.events.map((ev) => (
              <div
                key={ev.id}
                className="relative rounded-lg border border-navy-800 bg-navy-950/80 p-3 text-xs"
              >
                <span
                  className={`absolute -left-[27px] top-3.5 h-3 w-3 rounded-full border-2 border-navy-950 ${
                    ev.channel === "BANK"
                      ? "bg-emerald-400"
                      : ev.channel === "IPDR"
                      ? "bg-purple-400"
                      : "bg-cyber-400"
                  }`}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-brass-300">
                      {ev.dateTime} IST
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        ev.channel === "BANK"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : ev.channel === "IPDR"
                          ? "bg-purple-500/20 text-purple-300"
                          : "bg-cyber-500/20 text-cyber-300"
                      }`}
                    >
                      {ev.channel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectCitation(ev.citation)}
                    className="font-mono text-[11px] text-cyber-400 hover:underline"
                  >
                    [File: {ev.citation.fileName}, Row {ev.citation.rowNumber}]
                  </button>
                </div>
                <div className="mt-1 font-semibold text-white">{ev.title}</div>
                <div className="mt-0.5 text-slate-400">{ev.subtitle}</div>
                {ev.highlight && (
                  <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                    <Activity className="h-3 w-3" /> {ev.highlight}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: FINANCIAL FLOW & MULE SUMMARY */}
      {subTab === "FINANCIAL" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
              <IndianRupee className="h-4 w-4" />
              Mule Counterparty Outflow Summary
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-navy-800 bg-navy-950 p-3">
                <div className="text-[11px] text-slate-400">Total Credits Traced</div>
                <div className="mt-1 text-lg font-bold text-emerald-400">
                  {formatInr(financial.totalCredit)}
                </div>
              </div>
              <div className="rounded-lg border border-navy-800 bg-navy-950 p-3">
                <div className="text-[11px] text-slate-400">Total Outward Layering</div>
                <div className="mt-1 text-lg font-bold text-rose-400">
                  {formatInr(financial.totalDebit)}
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-navy-700 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="py-2">Layer-2 Counterparty / UPI</th>
                    <th className="py-2">Modes</th>
                    <th className="py-2">Tx</th>
                    <th className="py-2 text-right">Outflow</th>
                    <th className="py-2 text-right">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-800">
                  {financial.counterparties.map((cp) => (
                    <tr key={cp.counterparty}>
                      <td className="py-2.5 font-mono font-medium text-white">{cp.counterparty}</td>
                      <td className="py-2.5 text-slate-300">{cp.modes.join(", ")}</td>
                      <td className="py-2.5 text-slate-300">{cp.txCount}</td>
                      <td className="py-2.5 text-right font-semibold text-rose-300">
                        {formatInr(cp.totalOutflow)}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectCitation(cp.citation)}
                          className="font-mono text-[11px] text-cyber-400 hover:underline"
                        >
                          Row {cp.citation.rowNumber}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Detected Financial Pattern Indicators (FR-8.5)
            </div>
            <div className="mt-3 space-y-2.5">
              {financial.indicators.map((ind) => (
                <div
                  key={ind.id}
                  className="rounded-lg border border-navy-800 bg-navy-950/80 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-300">{ind.label}</span>
                    <span className="font-mono font-bold text-white">
                      {formatInr(ind.amountInr)}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-300">{ind.detail}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ind.citations.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelectCitation(c)}
                        className="rounded border border-cyber-500/40 bg-cyber-500/10 px-2 py-0.5 font-mono text-[10px] text-cyber-300 hover:bg-cyber-500/20"
                      >
                        [File: {c.fileName}, Row {c.rowNumber}]
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
