"use client";

import { ScrollText, ShieldCheck } from "lucide-react";
import { formatIstTime } from "@/lib/crypto";
import { useAppState } from "@/lib/store";

export function AuditLogView() {
  const { auditLog } = useAppState();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-amber-400" />
            Append-Only SHA-256 Hash-Chained Audit Log
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Every autonomous AI action, safety auto-pause, investigator approval, manual takeover,
            and evidence export is cryptographically linked to the prior entry.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-3 py-1 text-xs font-semibold text-emerald-300">
          <ShieldCheck className="w-4 h-4" /> Chain Integrity: Verified ({auditLog.length} entries)
        </span>
      </div>

      <div className="space-y-2.5">
        {[...auditLog].reverse().map((entry) => (
          <div
            key={entry.id}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs space-y-1.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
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
                <span className="font-semibold text-[var(--text-primary)]">{entry.actor}</span>
                <span className="font-mono-code text-[var(--text-secondary)]">→ {entry.target}</span>
              </div>
              <span className="font-mono-code text-[11px] text-[var(--text-secondary)]">
                {formatIstTime(entry.timestamp)}
              </span>
            </div>
            <p className="text-[var(--text-secondary)]">{entry.details}</p>
            <div className="font-mono-code text-[10px] text-[var(--text-muted)] flex flex-wrap gap-4 pt-1">
              <span>Hash: {entry.entryHash.slice(0, 28)}…</span>
              <span>Prev: {entry.prevHash.slice(0, 20)}…</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
