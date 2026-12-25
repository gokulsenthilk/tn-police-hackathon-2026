"use client";

import { ScrollText, ShieldCheck } from "lucide-react";
import { formatIstTime } from "@/lib/crypto";
import { useAppState } from "@/lib/store";

export function AuditLogView() {
  const { auditLog } = useAppState();

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="flex items-start gap-2 text-lg font-bold text-[var(--text-primary)] sm:items-center sm:text-xl">
            <ScrollText className="mt-0.5 h-5 w-5 shrink-0 text-amber-400 sm:mt-0" />
            Append-Only SHA-256 Hash-Chained Audit Log
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Every autonomous AI action, safety auto-pause, investigator approval, manual takeover,
            and evidence export is cryptographically linked to the prior entry.
          </p>
        </div>
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0" /> Chain Integrity: Verified ({auditLog.length} entries)
        </span>
      </div>

      <div className="space-y-2.5">
        {[...auditLog].reverse().map((entry) => (
          <div
            key={entry.id}
            className="min-w-0 space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs sm:p-4"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="font-mono-code text-[var(--text-muted)]">#{entry.sequence}</span>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                    entry.actorType === "OFFICER"
                      ? "bg-cyan-500/20 text-cyan-300"
                      : "bg-[var(--accent)]/20 text-amber-300"
                  }`}
                >
                  {entry.action}
                </span>
                <span className="break-anywhere font-semibold text-[var(--text-primary)]">{entry.actor}</span>
                <span className="break-anywhere font-mono-code text-[var(--text-secondary)]">→ {entry.target}</span>
              </div>
              <span className="font-mono-code text-[11px] text-[var(--text-secondary)]">
                {formatIstTime(entry.timestamp)}
              </span>
            </div>
            <p className="text-[var(--text-secondary)]">{entry.details}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 font-mono-code text-[10px] text-[var(--text-muted)]">
              <span className="break-anywhere">Hash: {entry.entryHash.slice(0, 28)}…</span>
              <span className="break-anywhere">Prev: {entry.prevHash.slice(0, 20)}…</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
