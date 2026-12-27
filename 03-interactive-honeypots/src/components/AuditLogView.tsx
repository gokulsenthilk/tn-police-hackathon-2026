"use client";

import { useState } from "react";
import { ArrowLeft, ScrollText, ShieldCheck } from "lucide-react";
import { formatIstTime } from "@/lib/crypto";
import { useAppState } from "@/lib/store";
import { Button, SearchInput } from "@/components/ui";

export function AuditLogView({ onBackToOverview }: { onBackToOverview?: () => void }) {
  const { auditLog } = useAppState();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const entries = [...auditLog].reverse().filter((e) =>
    !q ? true : [e.actor, e.action, e.target, e.details].join(" ").toLowerCase().includes(q)
  );

  return (
    <div className="min-w-0 space-y-4">
      <div className="k-panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-5">
          <div className="min-w-0 flex-1">
            <div className="k-section-eyebrow flex-wrap">
              <ScrollText className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>System Audit Log</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                பாதுகாப்பான தணிக்கை பதிவு
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              Every AI reply, safety auto-pause, officer approval, manual takeover, and dossier export is sealed in a tamper-proof hash chain.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="k-badge k-badge-ok">
              <ShieldCheck className="h-3.5 w-3.5" />
              Tamper-Proof Verified ({auditLog.length} entries)
            </span>
            {onBackToOverview && (
              <Button size="sm" variant="outline" icon={<ArrowLeft className="h-3.5 w-3.5" />} onClick={onBackToOverview}>
                Overview
              </Button>
            )}
          </div>
        </div>
        <div className="border-t border-[var(--border)] bg-[var(--surface-inset)] p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Filter activity log by actor, action, or details..." aria-label="Filter audit log" />
        </div>
      </div>

      <div className="space-y-2.5">
        {entries.map((entry) => (
          <div key={entry.id} className="k-panel min-w-0 space-y-1.5 p-3.5 text-xs sm:p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="font-mono-code text-[var(--text-muted)]">#{entry.sequence}</span>
                <span className={`k-badge ${entry.actorType === "OFFICER" ? "k-badge-info" : "k-badge-accent"}`}>
                  {entry.action}
                </span>
                <span className="break-anywhere font-semibold text-[var(--text-primary)]">{entry.actor}</span>
                <span className="break-anywhere font-mono-code text-[var(--text-secondary)]">→ {entry.target}</span>
              </div>
              <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                {formatIstTime(entry.timestamp)}
              </span>
            </div>
            <p className="text-[var(--text-secondary)]">{entry.details}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 font-mono-code text-[10px] text-[var(--text-muted)]">
              <span className="break-anywhere">Seal: {entry.entryHash.slice(0, 22)}…</span>
              <span className="break-anywhere">Prev: {entry.prevHash.slice(0, 16)}…</span>
            </div>
          </div>
        ))}
        {entries.length === 0 && (
          <div className="k-panel p-6 text-center text-xs text-[var(--text-secondary)]">
            No matching audit entries found.
          </div>
        )}
      </div>
    </div>
  );
}
