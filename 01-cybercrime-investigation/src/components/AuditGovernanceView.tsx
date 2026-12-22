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
          `Connected to local Ollama (${data.models?.length || 0} model(s) detected: ${(
            data.models || []
          )
            .slice(0, 3)
            .join(", ")})`
        );
      } else {
        setPingStatus(
          "Local Ollama not running at 127.0.0.1:11434 — deterministic offline SQL+Citation engine remains active."
        );
      }
    } catch {
      setPingStatus("Local health check failed; offline deterministic engine active.");
    } finally {
      setPinging(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Governance & Local AI Model Registry */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Local Model & Ollama Config (FR-14 & FR-15) */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Cpu className="h-4 w-4" />
              Local AI Model & Offline Engine (FR-14.1 – FR-15.12)
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
              100% Loopback / Offline
            </span>
          </div>

          <div className="mt-3 space-y-3 text-xs">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
              <div className="text-[10px] uppercase text-[var(--text-secondary)]">Active Engine Manifest (FR-15.9)</div>
              <div className="mt-0.5 font-semibold text-[var(--text-primary)]">{ollamaConfig.modelVersion}</div>
              <div className="mt-1 font-mono text-[10px] text-[var(--info)]">
                Package SHA-256: {shortHash(ollamaConfig.modelSha256)}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                <strong>Min Hardware (FR-15.12):</strong> {ollamaConfig.minHardwareSpec}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--text-primary)]">
                  Optional Local Ollama LLM (127.0.0.1 Only)
                </span>
                <Switch
                  checked={ollamaConfig.enabled}
                  onChange={(e) =>
                    onUpdateOllama({ ...ollamaConfig, enabled: e.target.checked })
                  }
                  label={ollamaConfig.enabled ? "Enabled" : "Disabled (Deterministic Default)"}
                />
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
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
              <div className="mt-2 flex items-center gap-2">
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
                {pingStatus && <span className="text-[11px] text-[var(--text-secondary)]">{pingStatus}</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Administrator Governance Controls (FR-13.3 & FR-15.6) */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--info)]">
            <UserCog className="h-4 w-4" />
            Administrator Governance & Anonymization (FR-1.2, FR-13.3, FR-15.6)
          </div>
          <p className="mt-2 text-xs text-[var(--text-secondary)]">
            Per <strong>FR-1.3</strong>, Administrators cannot run chat queries, parse case files,
            or generate notices, and cannot edit or delete audit records (<strong>FR-13.2</strong>).
            Administrators can export the tamper-evident audit log and produce{" "}
            <strong>anonymized case bundles</strong> (redacting names, phone numbers, bank accounts,
            and IPs) before any data leaves the workstation (<strong>FR-15.6</strong>).
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={role !== "ADMIN"}
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={() => onExportAudit("json")}
            >
              Export Audit Log (JSON)
            </Button>
            <Button
              variant="outline"
              disabled={role !== "ADMIN"}
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={() => onExportAudit("csv")}
            >
              Export Audit Log (CSV)
            </Button>
            <Button
              variant="secondary"
              disabled={role !== "ADMIN"}
              icon={<Lock className="h-3.5 w-3.5" />}
              onClick={onExportAnonymizedCase}
            >
              Export Anonymized Case ({activeCase.crimeNumber})
            </Button>
          </div>
          {role !== "ADMIN" && (
            <p className="mt-2.5 text-[11px] text-amber-300">
              Switch to <strong>Administrator</strong> role in the top header to enable Audit Export
              and Anonymized Export controls.
            </p>
          )}
        </div>
      </div>

      {/* Hash-Chained Append-Only Audit Trail */}
      <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Tamper-Evident Append-Only Audit Log (FR-13.1 & FR-13.2) · {auditLog.length} Entries
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
              chainValid
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-rose-500/20 text-rose-300"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {chainValid ? "SHA-256 Hash Chain Verified · 0 Tampered Entries" : "Chain Mismatch"}
          </span>
        </div>

        <div className="max-h-[430px] overflow-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-[var(--bg)] text-[10px] uppercase text-[var(--text-secondary)]">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Timestamp (IST)</th>
                <th className="px-3 py-2">User / Role</th>
                <th className="px-3 py-2">Action</th>
                <th className="px-3 py-2">Details & Source Ref</th>
                <th className="px-3 py-2">Entry Hash (Chained)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[...auditLog].reverse().map((entry) => (
                <tr key={entry.id} className="hover:bg-[var(--surface-hover)]">
                  <td className="px-3 py-2 font-mono text-[var(--text-secondary)]">{entry.sequence}</td>
                  <td className="px-3 py-2 font-mono text-[11px] text-[var(--text-secondary)]">
                    {entry.timestamp}
                  </td>
                  <td className="px-3 py-2">
                    <span className="font-medium text-[var(--text-primary)]">{entry.username}</span>{" "}
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                        entry.role === "ADMIN"
                          ? "bg-purple-500/20 text-purple-300"
                          : "bg-[var(--accent-soft)] text-[var(--accent)]"
                      }`}
                    >
                      {entry.role}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-[11px] font-semibold text-[var(--info)]">
                    {entry.action}
                  </td>
                  <td className="px-3 py-2 text-[var(--text-primary)]">
                    <div>{entry.details}</div>
                    {(entry.sourceRef || entry.modelVersion) && (
                      <div className="font-mono text-[10px] text-[var(--text-muted)]">
                        {entry.sourceRef ? `Ref: ${entry.sourceRef}` : ""}
                        {entry.modelVersion ? ` · Model: ${entry.modelVersion}` : ""}
                      </div>
                    )}
                  </td>
                  <td
                    className="px-3 py-2 font-mono text-[10px] text-emerald-400"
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
