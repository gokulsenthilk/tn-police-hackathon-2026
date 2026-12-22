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
        <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brass-400">
              <Cpu className="h-4 w-4" />
              Local AI Model & Offline Engine (FR-14.1 – FR-15.12)
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
              100% Loopback / Offline
            </span>
          </div>

          <div className="mt-3 space-y-3 text-xs">
            <div className="rounded-lg border border-navy-800 bg-navy-950/80 p-3">
              <div className="text-[10px] uppercase text-slate-400">Active Engine Manifest (FR-15.9)</div>
              <div className="mt-0.5 font-semibold text-white">{ollamaConfig.modelVersion}</div>
              <div className="mt-1 font-mono text-[10px] text-cyber-400">
                Package SHA-256: {shortHash(ollamaConfig.modelSha256)}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                <strong>Min Hardware (FR-15.12):</strong> {ollamaConfig.minHardwareSpec}
              </div>
            </div>

            <div className="rounded-lg border border-navy-800 bg-navy-950/80 p-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200">
                  Optional Local Ollama LLM (127.0.0.1 Only)
                </span>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={ollamaConfig.enabled}
                    onChange={(e) =>
                      onUpdateOllama({ ...ollamaConfig, enabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-brass-500"
                  />
                  <span className="text-[11px] text-slate-300">
                    {ollamaConfig.enabled ? "Enabled" : "Disabled (Deterministic Default)"}
                  </span>
                </label>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={ollamaConfig.endpoint}
                  onChange={(e) =>
                    onUpdateOllama({ ...ollamaConfig, endpoint: e.target.value })
                  }
                  className="rounded border border-navy-700 bg-navy-900 px-2.5 py-1.5 font-mono text-[11px] text-white"
                  placeholder="http://127.0.0.1:11434"
                />
                <input
                  type="text"
                  value={ollamaConfig.modelName}
                  onChange={(e) =>
                    onUpdateOllama({ ...ollamaConfig, modelName: e.target.value })
                  }
                  className="rounded border border-navy-700 bg-navy-900 px-2.5 py-1.5 font-mono text-[11px] text-white"
                  placeholder="qwen2.5:7b-instruct-q4_K_M"
                />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  disabled={pinging}
                  onClick={testOllama}
                  className="inline-flex items-center gap-1.5 rounded border border-cyber-500/50 bg-cyber-500/15 px-3 py-1 text-[11px] font-medium text-cyber-300 hover:bg-cyber-500/25"
                >
                  <RefreshCw className={`h-3 w-3 ${pinging ? "animate-spin" : ""}`} />
                  Ping Local Ollama
                </button>
                {pingStatus && <span className="text-[11px] text-slate-300">{pingStatus}</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Administrator Governance Controls (FR-13.3 & FR-15.6) */}
        <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyber-400">
            <UserCog className="h-4 w-4" />
            Administrator Governance & Anonymization (FR-1.2, FR-13.3, FR-15.6)
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Per <strong>FR-1.3</strong>, Administrators cannot run chat queries, parse case files,
            or generate notices, and cannot edit or delete audit records (<strong>FR-13.2</strong>).
            Administrators can export the tamper-evident audit log and produce{" "}
            <strong>anonymized case bundles</strong> (redacting names, phone numbers, bank accounts,
            and IPs) before any data leaves the workstation (<strong>FR-15.6</strong>).
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={role !== "ADMIN"}
              onClick={() => onExportAudit("json")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brass-500 px-3.5 py-2 text-xs font-semibold text-navy-950 hover:bg-brass-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> Export Audit Log (JSON)
            </button>
            <button
              type="button"
              disabled={role !== "ADMIN"}
              onClick={() => onExportAudit("csv")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-brass-500/50 bg-brass-500/15 px-3.5 py-2 text-xs font-semibold text-brass-300 hover:bg-brass-500/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> Export Audit Log (CSV)
            </button>
            <button
              type="button"
              disabled={role !== "ADMIN"}
              onClick={onExportAnonymizedCase}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyber-500/50 bg-cyber-500/15 px-3.5 py-2 text-xs font-semibold text-cyber-300 hover:bg-cyber-500/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Lock className="h-3.5 w-3.5" /> Export Anonymized Case ({activeCase.crimeNumber})
            </button>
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
      <div className="overflow-hidden rounded-xl border border-navy-700 bg-navy-900/90">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-700 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white">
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
            <thead className="sticky top-0 bg-navy-950 text-[10px] uppercase text-slate-400">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Timestamp (IST)</th>
                <th className="px-3 py-2">User / Role</th>
                <th className="px-3 py-2">Action</th>
                <th className="px-3 py-2">Details & Source Ref</th>
                <th className="px-3 py-2">Entry Hash (Chained)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {[...auditLog].reverse().map((entry) => (
                <tr key={entry.id} className="hover:bg-navy-800/40">
                  <td className="px-3 py-2 font-mono text-slate-400">{entry.sequence}</td>
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-300">
                    {entry.timestamp}
                  </td>
                  <td className="px-3 py-2">
                    <span className="font-medium text-white">{entry.username}</span>{" "}
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                        entry.role === "ADMIN"
                          ? "bg-purple-500/20 text-purple-300"
                          : "bg-brass-500/20 text-brass-300"
                      }`}
                    >
                      {entry.role}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-[11px] font-semibold text-cyber-300">
                    {entry.action}
                  </td>
                  <td className="px-3 py-2 text-slate-200">
                    <div>{entry.details}</div>
                    {(entry.sourceRef || entry.modelVersion) && (
                      <div className="font-mono text-[10px] text-slate-500">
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
