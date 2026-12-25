"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Download,
  Lock,
  RefreshCw,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { shortHash } from "@/lib/crypto";
import { AuditLogEntry, InvestigationCase, OllamaConfig, UserRole } from "@/lib/types";
import { Button, Input, Switch } from "@/components/ui";

interface Props {
  auditLog: AuditLogEntry[];
  chainValid: boolean;
  role: UserRole;
  activeCase: InvestigationCase;
  ollamaConfig: OllamaConfig;
  onUpdateOllama: (cfg: OllamaConfig) => void;
  onExportAudit: (format: "json" | "csv") => void;
  onExportAnonymizedCase: () => void;
}

export default function AuditGovernanceView({
  auditLog,
  chainValid,
  role,
  activeCase,
  ollamaConfig,
  onUpdateOllama,
  onExportAudit,
  onExportAnonymizedCase,
}: Props) {
  const [pingStatus, setPingStatus] = useState<string | null>(null);
  const [pinging, setPinging] = useState(false);

  const testOllama = async () => {
    setPinging(true);
    setPingStatus(null);
    try {
      if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "true") {
        setPingStatus(
          "Static GitHub Pages mode: local Ollama backend unavailable — deterministic in-browser SQL+Citation engine is active."
        );
        return;
      }
      const res = await fetch(
        `/api/health?ollama=${encodeURIComponent(ollamaConfig.endpoint)}`
      );
      const data = await res.json();
      if (data.ollamaReachable) {
        setPingStatus(
          `Connected to local Ollama (${data.models?.length || 0} model(s): ${(
            data.models || []
          )
            .slice(0, 3)
            .join(", ")})`
        );
      } else {
        setPingStatus(
          "Local Ollama unreachable at 127.0.0.1:11434 — deterministic offline engine active."
        );
      }
    } catch {
      setPingStatus("Local health check failed; offline deterministic engine active.");
    } finally {
      setPinging(false);
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      {/* Top Governance & Local AI Model Registry */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        {/* Local Model & Ollama Config */}
        <div className="k-panel overflow-hidden">
          <div className="k-panel-head">
            <span className="k-section-eyebrow">
              <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" />
              Local AI Model & Offline Engine
            </span>
            <span className="k-badge k-badge-ok">100% Loopback</span>
          </div>

          <div className="space-y-3 p-4 text-xs">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Active Engine Manifest
              </div>
              <div className="mt-1 break-words font-semibold text-[var(--text-primary)]">
                {ollamaConfig.modelVersion}
              </div>
              <div className="mt-1 break-all font-mono text-[10.5px] text-[var(--info)]">
                SHA-256: {shortHash(ollamaConfig.modelSha256)}
              </div>
              <div className="mt-1 break-words text-[11px] text-[var(--text-secondary)]">
                Min Hardware: {ollamaConfig.minHardwareSpec}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 break-words font-semibold text-[var(--text-primary)]">
                  Optional Local Ollama (127.0.0.1)
                </span>
                <Switch
                  checked={ollamaConfig.enabled}
                  onChange={(e) =>
                    onUpdateOllama({ ...ollamaConfig, enabled: e.target.checked })
                  }
                  label={ollamaConfig.enabled ? "Enabled" : "Disabled"}
                />
              </div>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                <Input
                  type="text"
                  fieldSize="sm"
                  value={ollamaConfig.endpoint}
                  onChange={(e) =>
                    onUpdateOllama({ ...ollamaConfig, endpoint: e.target.value })
                  }
                  className="font-mono"
                  placeholder="http://127.0.0.1:11434"
                />
                <Input
                  type="text"
                  fieldSize="sm"
                  value={ollamaConfig.modelName}
                  onChange={(e) =>
                    onUpdateOllama({ ...ollamaConfig, modelName: e.target.value })
                  }
                  className="font-mono"
                  placeholder="qwen2.5:7b-instruct-q4_K_M"
                />
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pinging}
                  loading={pinging}
                  icon={<RefreshCw className="h-3 w-3" />}
                  onClick={testOllama}
                >
                  Ping Local Ollama
                </Button>
                {pingStatus && (
                  <span className="min-w-0 break-words text-[11px] text-[var(--text-secondary)]">{pingStatus}</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Administrator Governance Controls */}
        <div className="k-panel overflow-hidden">
          <div className="k-panel-head">
            <span className="k-section-eyebrow">
              <UserCog className="h-3.5 w-3.5 text-[var(--info)]" />
              Governance & Anonymized Export
            </span>
          </div>
          <div className="p-4">
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Administrators cannot query cases, parse evidence, generate notices, or modify audit
              records. They can export the tamper-evident audit log and generate{" "}
              <strong className="text-[var(--text-primary)]">anonymized case bundles</strong>{" "}
              (redacting names, phone numbers, bank accounts, and IPs) before any data leaves the
              workstation.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="primary"
                disabled={role !== "ADMIN"}
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => onExportAudit("json")}
              >
                Export Audit (JSON)
              </Button>
              <Button
                variant="outline"
                disabled={role !== "ADMIN"}
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => onExportAudit("csv")}
              >
                Export Audit (CSV)
              </Button>
              <Button
                variant="secondary"
                disabled={role !== "ADMIN"}
                icon={<Lock className="h-3.5 w-3.5" />}
                onClick={onExportAnonymizedCase}
              >
                Anonymized Bundle ({activeCase.crimeNumber})
              </Button>
            </div>
            {role !== "ADMIN" && (
              <div className="k-callout k-callout-warn mt-3">
                <span>
                  Switch to <strong>Admin</strong> in the header to enable audit and anonymized
                  export controls.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hash-Chained Append-Only Audit Trail */}
      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--ok)]" />
            Append-Only Audit Trail · {auditLog.length} Entries
          </span>
          <span className={chainValid ? "k-badge k-badge-ok" : "k-badge k-badge-crit"}>
            <CheckCircle2 className="h-3 w-3" />
            {chainValid ? "SHA-256 Chain Verified · 0 Tampered" : "Chain Mismatch"}
          </span>
        </div>

        <div className="table-scroll max-h-[430px] overflow-auto">
          <table className="k-table">
            <thead className="sticky top-0 z-10">
              <tr>
                <th>#</th>
                <th>Timestamp (IST)</th>
                <th>User / Role</th>
                <th>Action</th>
                <th>Details & Source Ref</th>
                <th>Entry Hash</th>
              </tr>
            </thead>
            <tbody>
              {[...auditLog].reverse().map((entry) => (
                <tr key={entry.id}>
                  <td className="font-mono tabular-nums text-[var(--text-muted)]">
                    {entry.sequence}
                  </td>
                  <td className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                    {entry.timestamp}
                  </td>
                  <td>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {entry.username}
                    </span>{" "}
                    <span
                      className={
                        entry.role === "ADMIN"
                          ? "k-badge k-badge-violet ml-1"
                          : "k-badge k-badge-accent ml-1"
                      }
                    >
                      {entry.role}
                    </span>
                  </td>
                  <td className="font-mono text-[11px] font-semibold text-[var(--info)]">
                    {entry.action}
                  </td>
                  <td className="min-w-[12rem] text-[var(--text-primary)]">
                    <div className="break-words">{entry.details}</div>
                    {(entry.sourceRef || entry.modelVersion) && (
                      <div className="mt-0.5 break-all font-mono text-[10px] text-[var(--text-muted)]">
                        {entry.sourceRef ? `Ref: ${entry.sourceRef}` : ""}
                        {entry.modelVersion ? ` · ${entry.modelVersion}` : ""}
                      </div>
                    )}
                  </td>
                  <td
                    className="font-mono text-[10.5px] text-[var(--ok)]"
                    title={`Prev: ${entry.prevHash}\nCurr: ${entry.entryHash}`}
                  >
                    {shortHash(entry.entryHash)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
