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
import { Button, SegmentedControl } from "@/components/ui";
import { Citation, CrossCaseMatch, InvestigationCase } from "@/lib/types";

interface Props {
  activeCase: InvestigationCase;
  crossCaseMatches: CrossCaseMatch[];
  onSelectCitation: (citation: Citation) => void;
  onOpenCaseFiles?: () => void;
}

const NODE_COLORS: Record<GraphNode["kind"], { fill: string; stroke: string; badge: string }> = {
  SUSPECT: { fill: "var(--graph-node)", stroke: "#c4932a", badge: "Suspect / Subscriber" },
  PHONE: { fill: "var(--graph-node)", stroke: "#2563eb", badge: "Mobile Number" },
  IMEI: { fill: "var(--graph-node)", stroke: "#7c3aed", badge: "Handset IMEI" },
  IP: { fill: "var(--graph-node)", stroke: "#0d9488", badge: "IP Address" },
  BANK: { fill: "var(--graph-node)", stroke: "#059669", badge: "Bank Account" },
  UPI: { fill: "var(--graph-node)", stroke: "#a21caf", badge: "UPI Handle" },
};

export default function AnalyticsView({
  activeCase,
  crossCaseMatches,
  onSelectCitation,
  onOpenCaseFiles,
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
    <div className="min-w-0 space-y-4">
      {/* Sub-navigation + Judicial Safeguard */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="seg-scroll w-full max-w-full sm:w-auto">
          <SegmentedControl
            ariaLabel="Analytics view"
            value={subTab}
            onChange={setSubTab}
            options={[
              { value: "GRAPH", label: "Connection Map" },
              { value: "TIMELINE", label: `Event Timeline (${timeline.events.length})` },
              { value: "FINANCIAL", label: "Money Flow & Alerts" },
            ]}
          />
        </div>
        <div className="flex min-w-0 items-start gap-2 text-[11.5px] text-[var(--text-secondary)]">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--warn)]" />
          <span>
            <strong className="text-[var(--text-primary)]">Investigation Aid Only:</strong>{" "}
            Connections and alerts must be verified by the Investigating Officer and are not conclusions of guilt.
          </span>
        </div>
      </div>

      {/* SUBTAB 1: ENTITY RELATIONSHIP GRAPH */}
      {subTab === "GRAPH" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="k-panel min-w-0 overflow-hidden lg:col-span-2">
            <div className="k-panel-head">
              <div className="k-section-eyebrow">
                <GitBranch className="h-3.5 w-3.5 text-[var(--accent)]" />
                Connection Map
              </div>
              <div className="flex flex-wrap gap-3 text-[10.5px]">
                {Object.entries(NODE_COLORS).map(([k, v]) => (
                  <span key={k} className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: v.stroke }}
                    />
                    {v.badge}
                  </span>
                ))}
              </div>
            </div>
            <div className="border-b border-[var(--border)] bg-[var(--surface-inset)] px-4 py-1.5 text-[11px] text-[var(--text-muted)]">
              Tap any box below to see details. <span className="sm:hidden">Swipe sideways to view the full map.</span>
            </div>

            <div className="table-scroll bg-[var(--graph-bg)] p-3">
              {graph.nodes.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
                  <GitBranch className="h-8 w-8 text-[var(--accent)]" />
                  <div className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">
                    No connections to display yet
                  </div>
                  <p className="mt-1 max-w-md text-xs text-[var(--text-secondary)]">
                    Add call records (CDR), SIM owner details (CAF), or bank statements in Case Files to build the visual connection map.
                  </p>
                  {onOpenCaseFiles && (
                    <div className="mt-4">
                      <Button variant="primary" size="sm" onClick={onOpenCaseFiles}>
                        Go to Case Files
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
              <svg viewBox="0 0 1000 500" className="h-[320px] w-full min-w-[640px] sm:h-[440px] sm:min-w-[780px]">
                {/* Column headers */}
                {[
                  { x: 105, t: "SUBSCRIBERS" },
                  { x: 300, t: "MOBILE NUMBERS" },
                  { x: 500, t: "DEVICES & IPS" },
                  { x: 705, t: "BANK ACCOUNTS" },
                  { x: 895, t: "UPI HANDLES" },
                ].map((c) => (
                  <text
                    key={c.t}
                    x={c.x}
                    y={22}
                    textAnchor="middle"
                    fill="var(--graph-muted)"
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
                        stroke="var(--graph-edge)"
                        strokeWidth="1.25"
                        strokeOpacity="0.8"
                      />
                      <rect
                        x={midX - 38}
                        y={midY - 8}
                        width={76}
                        height={15}
                        rx={4}
                        fill="var(--surface)"
                        stroke="var(--border)"
                      />
                      <text
                        x={midX}
                        y={midY + 3}
                        textAnchor="middle"
                        fill="var(--graph-muted)"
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
                          rx={10}
                          fill="none"
                          stroke="var(--accent)"
                          strokeWidth="1.75"
                          strokeDasharray="4 3"
                        />
                      )}
                      <rect
                        x={n.x - 80}
                        y={n.y - 22}
                        width={160}
                        height={44}
                        rx={7}
                        fill={palette.fill}
                        stroke={isSel ? "var(--text-primary)" : palette.stroke}
                        strokeWidth={isSel ? 2.25 : 1.4}
                      />
                      <text
                        x={n.x}
                        y={n.y - 3}
                        textAnchor="middle"
                        fill="var(--graph-label)"
                        fontSize="10"
                        fontWeight="700"
                      >
                        {n.label.length > 22 ? n.label.slice(0, 20) + "…" : n.label}
                      </text>
                      <text
                        x={n.x}
                        y={n.y + 12}
                        textAnchor="middle"
                        fill="var(--graph-muted)"
                        fontSize="8.5"
                      >
                        {n.crossCase ? "CROSS-CASE MATCH" : n.sublabel.slice(0, 24)}
                      </text>
                    </g>
                  );
                })}
              </svg>
              )}
            </div>
          </div>

          {/* Selected Node Inspector + Top Contacted Numbers */}
          <div className="space-y-4">
            <div className="k-panel overflow-hidden">
              <div className="k-panel-head">
                <span className="k-section-eyebrow">Selected Item Details</span>
              </div>
              <div className="p-4">
                {selectedNode ? (
                  <div className="space-y-2.5 text-xs">
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        {selectedNode.kind}
                      </div>
                      <div className="mt-0.5 break-all font-mono text-sm font-bold text-[var(--text-primary)]">
                        {selectedNode.label}
                      </div>
                      <div className="mt-1 text-[var(--text-secondary)]">{selectedNode.sublabel}</div>
                      {selectedNode.crossCase && (
                        <div className="mt-2">
                          <span className="k-badge k-badge-accent">
                            <Link2 className="h-3 w-3" /> Shared across multiple cases
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Connected edges:{" "}
                      <strong className="font-mono text-[var(--text-primary)]">
                        {
                          graph.edges.filter(
                            (e) => e.from === selectedNode.id || e.to === selectedNode.id
                          ).length
                        }
                      </strong>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    Tap any box in the connection map to inspect person, phone, device, or bank links.
                    Dashed borders mark items shared across multiple cases.
                  </p>
                )}
              </div>
            </div>

            <div className="k-panel overflow-hidden">
              <div className="k-panel-head">
                <span className="k-section-eyebrow">
                  <PhoneCall className="h-3.5 w-3.5 text-[var(--info)]" />
                  Top Contacted Numbers
                </span>
              </div>
              <div className="divide-y divide-[var(--border)]">
                {rankings.slice(0, 4).map((r) => (
                  <div key={r.number} className="p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="min-w-0 break-all font-mono font-semibold text-[var(--text-primary)]">
                        {r.number}
                      </span>
                      <span className="k-badge k-badge-info font-mono">
                        {r.callCount} calls · {r.totalDurationSec}s
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {r.subscriberName}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {r.nightCalls > 0 && (
                        <span className="k-badge k-badge-violet">{r.nightCalls} night</span>
                      )}
                      {r.callForwardCount > 0 && (
                        <span className="k-badge k-badge-warn">CALL_FWD</span>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectCitation(r.sampleCitation)}
                        className="ml-auto font-mono text-[10.5px] text-[var(--info)] hover:underline"
                      >
                        {r.sampleCitation.fileName}:{r.sampleCitation.rowNumber}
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
        <div className="k-panel overflow-hidden">
          <div className="k-panel-head">
            <div>
              <div className="k-section-eyebrow">
                <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                Step-by-Step Timeline (Calls, Internet & Bank)
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {timeline.correlatedPairs} bank transfer(s) happened within ±{windowMinutes}{" "}
                minutes of a call or internet session.
              </p>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
              <span className="text-[var(--text-muted)]">Window</span>
              <SegmentedControl
                ariaLabel="Correlation window"
                size="sm"
                value={String(windowMinutes) as "15" | "30" | "60"}
                onChange={(next) => setWindowMinutes(Number(next))}
                options={[
                  { value: "15", label: "±15m" },
                  { value: "30", label: "±30m" },
                  { value: "60", label: "±60m" },
                ]}
              />
            </div>
          </div>

          <div className="p-3 sm:p-5">
            <div className="relative space-y-3 border-l-2 border-[var(--border)] pl-5">
              {timeline.events.map((ev) => (
                <div
                  key={ev.id}
                  className="relative rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3.5 text-xs"
                >
                  <span
                    className={`absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-[var(--surface)] ${
                      ev.channel === "BANK"
                        ? "bg-[var(--ok)]"
                        : ev.channel === "IPDR"
                        ? "bg-[var(--violet)]"
                        : "bg-[var(--info)]"
                    }`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--accent)]">
                        {ev.dateTime} IST
                      </span>
                      <span
                        className={
                          ev.channel === "BANK"
                            ? "k-badge k-badge-ok"
                            : ev.channel === "IPDR"
                            ? "k-badge k-badge-violet"
                            : "k-badge k-badge-info"
                        }
                      >
                        {ev.channel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectCitation(ev.citation)}
                      className="max-w-full break-all text-left font-mono text-[10.5px] text-[var(--info)] hover:underline"
                    >
                      {ev.citation.fileName}:{ev.citation.rowNumber}
                    </button>
                  </div>
                  <div className="mt-1.5 font-semibold text-[var(--text-primary)]">{ev.title}</div>
                  <div className="mt-0.5 text-[var(--text-secondary)]">{ev.subtitle}</div>
                  {ev.highlight && (
                    <div className="mt-2">
                      <span className="k-badge k-badge-warn">
                        <Activity className="h-3 w-3" /> {ev.highlight}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: FINANCIAL FLOW & MULE SUMMARY */}
      {subTab === "FINANCIAL" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="k-panel overflow-hidden">
            <div className="k-panel-head">
              <span className="k-section-eyebrow">
                <IndianRupee className="h-3.5 w-3.5 text-[var(--ok)]" />
                Where Stolen Money Was Sent
              </span>
            </div>
            <div className="grid grid-cols-2 border-b border-[var(--border)] bg-[var(--surface-inset)]">
              <div className="border-r border-[var(--border)] px-4 py-3">
                <div className="k-kpi-label">Money Received</div>
                <div className="k-kpi-value text-[var(--ok)]">
                  {formatInr(financial.totalCredit)}
                </div>
              </div>
              <div className="px-4 py-3">
                <div className="k-kpi-label">Money Sent Out</div>
                <div className="k-kpi-value text-[var(--crit)]">
                  {formatInr(financial.totalDebit)}
                </div>
              </div>
            </div>

            <div className="table-scroll">
              <table className="k-table">
                <thead>
                  <tr>
                    <th>Counterparty / UPI</th>
                    <th>Modes</th>
                    <th>Tx</th>
                    <th className="text-right">Outflow</th>
                    <th className="text-right">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {financial.counterparties.map((cp) => (
                    <tr key={cp.counterparty}>
                      <td className="break-all font-mono font-medium text-[var(--text-primary)]">
                        {cp.counterparty}
                      </td>
                      <td className="text-[var(--text-secondary)]">{cp.modes.join(", ")}</td>
                      <td className="font-mono tabular-nums text-[var(--text-secondary)]">
                        {cp.txCount}
                      </td>
                      <td className="text-right font-mono font-semibold tabular-nums text-[var(--crit)]">
                        {formatInr(cp.totalOutflow)}
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => onSelectCitation(cp.citation)}
                          className="font-mono text-[10.5px] text-[var(--info)] hover:underline"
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

          <div className="k-panel overflow-hidden">
            <div className="k-panel-head">
              <span className="k-section-eyebrow">
                <Activity className="h-3.5 w-3.5 text-[var(--warn)]" />
                Suspicious Money Patterns
              </span>
            </div>
            <div className="divide-y divide-[var(--border)]">
              {financial.indicators.map((ind) => (
                <div key={ind.id} className="p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 break-words font-semibold text-[var(--text-primary)]">{ind.label}</span>
                    <span className="shrink-0 font-mono font-bold tabular-nums text-[var(--warn)]">
                      {formatInr(ind.amountInr)}
                    </span>
                  </div>
                  <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">{ind.detail}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ind.citations.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelectCitation(c)}
                        className="max-w-full break-all rounded border border-[var(--info)]/35 bg-[var(--info-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--info)] hover:opacity-85"
                      >
                        {c.fileName}:{c.rowNumber}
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
