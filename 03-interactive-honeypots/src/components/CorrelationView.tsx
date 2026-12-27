"use client";

import { Check, Network, X } from "lucide-react";
import { useAppState } from "@/lib/store";
import { Button, ButtonGroup } from "@/components/ui";

interface GraphNode {
  id: string;
  label: string;
  platform: string;
  x: number;
  y: number;
  color: string;
}

const PLATFORM_COLORS: Record<string, string> = {
  Telegram: "var(--plat-telegram)",
  WhatsApp: "var(--plat-whatsapp)",
  Instagram: "var(--plat-instagram)",
  "E-Commerce": "var(--plat-ecom)",
  "Facebook Messenger": "var(--plat-messenger)",
  X: "var(--plat-x)",
};

export function CorrelationView() {
  const { correlations, updateCorrelationVerification } = useAppState();

  // Build deduplicated nodes arranged in a clean non-overlapping circle/grid
  const nodeMap = new Map<string, { label: string; platform: string }>();
  for (const c of correlations) {
    nodeMap.set(c.sourceAccount, { label: c.sourceAccount, platform: c.sourcePlatform });
    nodeMap.set(c.targetAccount, { label: c.targetAccount, platform: c.targetPlatform });
  }

  const nodeList = Array.from(nodeMap.entries());
  const cx = 420;
  const cy = 190;
  const rx = 285;
  const ry = 130;

  const nodes: GraphNode[] = nodeList.map(([id, info], idx) => {
    const angle = (2 * Math.PI * idx) / Math.max(1, nodeList.length) - Math.PI / 2;
    return {
      id,
      label: info.label.length > 26 ? info.label.slice(0, 24) + "…" : info.label,
      platform: info.platform,
      x: cx + rx * Math.cos(angle),
      y: cy + ry * Math.sin(angle),
      color: PLATFORM_COLORS[info.platform] ?? "#94a3b8",
    };
  });

  const byId = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="min-w-0 space-y-4">
      <div className="k-panel px-4 py-4 sm:px-5">
        <div className="k-section-eyebrow flex-wrap">
          <Network className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>Cross-Platform Shared Links</span>
          <span className="text-[var(--border-strong)]">·</span>
          <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
            தளங்களுக்கு இடையேயான தொடர்புகள்
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          Shows accounts across Telegram, WhatsApp, Instagram, and fake storefronts that reuse the same UPI ID, phone number, bank account, or domain. Shared indicators remain investigative leads until approved by an officer.
        </p>
      </div>

      {/* Visual SVG Correlation Graph */}
      <section className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[var(--text-secondary)]">
            Identity &amp; Infrastructure Correlation Map ({nodes.length} Accounts ·{" "}
            {correlations.length} Shared-Indicator Edges)
          </span>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            {Object.entries(PLATFORM_COLORS)
              .slice(0, 4)
              .map(([plat, col]) => (
                <span key={plat} className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: col }}
                  />
                  {plat}
                </span>
              ))}
          </div>
        </div>
        <p className="mb-2 text-[11px] text-[var(--text-muted)] lg:hidden">
          Swipe sideways to inspect the full correlation map.
        </p>
        <div className="max-w-full overflow-x-auto overscroll-x-contain">
        <svg
          viewBox="0 0 840 380"
          className="h-[280px] w-full min-w-[680px] rounded-lg border border-[var(--border)] bg-[var(--graph-bg)] sm:h-[360px]"
        >
          {/* Edges */}
          {correlations.map((edge, idx) => {
            const a = byId.get(edge.sourceAccount);
            const b = byId.get(edge.targetAccount);
            if (!a || !b) return null;
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2 + (idx % 2 === 0 ? -12 : 12);
            const strokeColor =
              edge.verification === "Accepted"
                ? "#10b981"
                : edge.verification === "Rejected"
                  ? "#ef4444"
                  : "#f59e0b";
            return (
              <g key={edge.id}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={strokeColor}
                  strokeWidth={edge.verification === "Accepted" ? 2.5 : 1.8}
                  strokeDasharray={edge.verification === "Pending" ? "6 4" : undefined}
                  opacity={0.85}
                />
                <rect
                  x={mx - 88}
                  y={my - 11}
                  width={176}
                  height={22}
                  rx={5}
                  fill="var(--graph-node)"
                  stroke={strokeColor}
                  strokeWidth={1}
                />
                <text
                  x={mx}
                  y={my + 4}
                  textAnchor="middle"
                  fill="var(--graph-label)"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {edge.sharedIndicatorValue.length > 24
                    ? edge.sharedIndicatorValue.slice(0, 22) + "…"
                    : edge.sharedIndicatorValue}
                </text>
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => (
            <g key={node.id}>
              <rect
                x={node.x - 95}
                y={node.y - 24}
                width={190}
                height={48}
                rx={10}
                fill="var(--graph-node)"
                stroke={node.color}
                strokeWidth={2}
              />
              <text
                x={node.x}
                y={node.y - 5}
                textAnchor="middle"
                fill={node.color}
                fontSize="10"
                fontWeight="700"
              >
                {node.platform.toUpperCase()}
              </text>
              <text
                x={node.x}
                y={node.y + 12}
                textAnchor="middle"
                fill="var(--graph-label)"
                fontSize="11"
                fontFamily="monospace"
              >
                {node.label}
              </text>
            </g>
          ))}
        </svg>
        </div>
      </section>

      {/* Officer Approval / Rejection Table */}
      <section className="min-w-0 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-400">
          Suggested Account Associations (Mandatory Officer Review)
        </h2>
        <div className="space-y-3">
          {correlations.map((corr) => (
            <div
              key={corr.id}
              className="flex min-w-0 flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-4"
            >
              <div className="min-w-0 max-w-2xl space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="break-anywhere font-semibold text-cyan-300">
                    {corr.sourcePlatform}: {corr.sourceAccount}
                  </span>
                  <span className="text-[var(--text-muted)]">↔</span>
                  <span className="break-anywhere font-semibold text-emerald-300">
                    {corr.targetPlatform}: {corr.targetAccount}
                  </span>
                  <span className="break-anywhere rounded border border-amber-500/40 bg-[var(--accent)]/15 px-2 py-0.5 font-mono-code text-[11px] text-amber-200">
                    {corr.sharedIndicatorType.toUpperCase()}: {corr.sharedIndicatorValue}
                  </span>
                </div>
                <p className="leading-relaxed text-[var(--text-secondary)]">{corr.rationale}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                    corr.verification === "Accepted"
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                      : corr.verification === "Rejected"
                        ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
                        : "bg-[var(--accent)]/15 text-amber-300 border-amber-500/40"
                  }`}
                >
                  {corr.verification}
                </span>
                <ButtonGroup>
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<Check className="w-3.5 h-3.5" />}
                    onClick={() => updateCorrelationVerification(corr.id, "Accepted")}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    icon={<X className="w-3.5 h-3.5" />}
                    onClick={() => updateCorrelationVerification(corr.id, "Rejected")}
                  >
                    Reject
                  </Button>
                </ButtonGroup>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
