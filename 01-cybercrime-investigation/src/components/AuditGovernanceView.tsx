"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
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
import { Button, Input, SearchableSelect, Switch } from "@/components/ui";

interface Props {
  auditLog: AuditLogEntry[];
  chainValid: boolean;
  role: UserRole;
  cases: InvestigationCase[];
  activeCase: InvestigationCase;
  ollamaConfig: OllamaConfig;
  onUpdateOllama: (cfg: OllamaConfig) => void;
  onExportAudit: (format: "json" | "csv") => void;
  onExportAnonymizedCase: (caseId: string) => void;
  onBackToCases?: () => void;
}

const ACTION_LABELS: Record<AuditLogEntry["action"], string> = {
  LOGIN: "Signed In",
  LOGOUT: "Signed Out",
  ROLE_SWITCH: "Role Switched",
  SCREEN_LOCK: "Screen Locked",
  CASE_CREATE: "Case Created",
  CASE_ACCESS: "Case Opened",
  FOLDER_SCAN: "File Added",
  FILE_PARSE: "File Processed",
  OCR_RUN: "Scan Text Extracted",
  CHAT_QUERY: "AI Question Asked",
  CITATION_INSPECT: "Viewed Source Proof",
  STEP_APPROVE: "Step Approval Updated",
  LEGAL_REQUEST: "Legal Sections Viewed",
  DOC_GENERATE: "Draft Notice Generated",
  AUDIT_EXPORT: "Activity Log Exported",
  ANONYMIZED_EXPORT: "Privacy-Safe Export",
  RBAC_DENIED: "Action Restricted",
  EXCEL_MAP: "Excel Sheet Mapped",
  BANK_REQUEST: "Bank Notice Updated",
  WALLET_INSPECT: "Wallet Inspected",
  WALLET_TRACE: "Wallet Path Traced",
  WALLET_VISUALIZE: "Wallet Flow Viewed",
  WALLET_ENTITY_EDIT: "Wallet Label Saved",
  WALLET_ALERT: "Watchlist Alert Created",
  WALLET_EXPORT: "Wallet Sheet Exported",
};

export default function AuditGovernanceView({
  auditLog,
  chainValid,
  role,
  cases,
  activeCase,
  ollamaConfig,
  onUpdateOllama,
  onExportAudit,
  onExportAnonymizedCase,
  onBackToCases,
}: Props) {
  const [pingStatus, setPingStatus] = useState<string | null>(null);
  const [pinging, setPinging] = useState(false);
  const [exportCaseId, setExportCaseId] = useState<string>(activeCase.id);
  const selectedExportCase = cases.find((c) => c.id === exportCaseId) || activeCase;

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
      {/* System-Wide Audit & Governance Header */}
      <div className="k-panel flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="k-section-eyebrow flex-wrap">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>System Audit & Governance</span>
            <span className="text-[var(--border-strong)]">·</span>
            <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
              தணிக்கை பதிவு & நிர்வாகம்
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Workstation-wide activity log across all cases, offline AI settings, and administrator exports.
          </p>
        </div>
        {onBackToCases && (
          <Button
            size="sm"
            variant="outline"
            icon={<ArrowLeft className="h-3.5 w-3.5" />}
            onClick={onBackToCases}
          >
            All Cases
          </Button>
        )}
      </div>

      {/* Top Governance & Local AI Model Registry */}
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        {/* Local AI Status & Optional Advanced Settings */}
        <div className="k-panel overflow-hidden">
          <div className="k-panel-head">
            <span className="k-section-eyebrow">
              <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" />
              Offline AI Status
            </span>
            <span className="k-badge k-badge-ok">Offline · Local Only</span>
          </div>

          <div className="space-y-3 p-4 text-xs">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3.5">
              <div className="font-semibold text-[var(--text-primary)]">
                Offline Investigation Engine Ready
              </div>
              <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                All case files, chats, and reports stay completely on this workstation. No case information is ever sent over the internet.
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                <span>Engine: <strong className="text-[var(--text-primary)]">{ollamaConfig.modelVersion}</strong></span>
              </div>
            </div>

            <details className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3.5">
              <summary className="cursor-pointer font-semibold text-[var(--text-primary)]">
                Advanced AI Engine Settings (IT / Admin)
              </summary>
              <div className="mt-3 space-y-3 border-t border-[var(--border)] pt-3">
                <div className="space-y-1 text-[11px] text-[var(--text-secondary)]">
                  <div className="break-all font-mono text-[10.5px] text-[var(--info)]">
                    Integrity Seal (SHA-256): {shortHash(ollamaConfig.modelSha256)}
                  </div>
                  <div className="break-words">
                    Hardware Spec: {ollamaConfig.minHardwareSpec}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0 break-words font-semibold text-[var(--text-primary)]">
                    Optional Local Ollama Server
                  </span>
                  <Switch
                    checked={ollamaConfig.enabled}
                    onChange={(e) =>
                      onUpdateOllama({ ...ollamaConfig, enabled: e.target.checked })
                    }
                    label={ollamaConfig.enabled ? "Enabled" : "Disabled"}
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    type="text"
                    fieldSize="sm"
                    value={ollamaConfig.endpoint}
                    onChange={(e) =>
                      onUpdateOllama({ ...ollamaConfig, endpoint: e.target.value })
                    }
                    className="font-mono"
                    placeholder="http://127.0.0.1:11434"
                    aria-label="Local Ollama server address"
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
                    aria-label="Local Ollama model name"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={pinging}
                    loading={pinging}
                    icon={<RefreshCw className="h-3 w-3" />}
                    onClick={testOllama}
                  >
                    Test Local Connection
                  </Button>
                  {pingStatus && (
                    <span className="min-w-0 break-words text-[11px] text-[var(--text-secondary)]">{pingStatus}</span>
                  )}
                </div>
              </div>
            </details>
          </div>
        </div>

        {/* Administrator Governance Controls */}
        <div className="k-panel overflow-hidden">
          <div className="k-panel-head">
            <span className="k-section-eyebrow">
              <UserCog className="h-3.5 w-3.5 text-[var(--info)]" />
              Admin Reports & Privacy Export
            </span>
          </div>
          <div className="p-4">
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              System Admins cannot ask case questions, process files, draft notices, or edit the activity log.
              They can download the tamper-proof activity log or create a{" "}
              <strong className="text-[var(--text-primary)]">privacy-safe case export</strong>{" "}
              (with names, phone numbers, bank accounts, and IP addresses automatically hidden).
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="primary"
                className="w-full sm:w-auto"
                disabled={role !== "ADMIN"}
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => onExportAudit("json")}
              >
                Download Log (JSON)
              </Button>
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                disabled={role !== "ADMIN"}
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => onExportAudit("csv")}
              >
                Download Log (CSV)
              </Button>
            </div>

            <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
              <div className="text-[11px] font-semibold text-[var(--text-primary)]">
                Privacy-Safe Case Export (Personal Info Hidden)
              </div>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <SearchableSelect
                    size="sm"
                    disabled={role !== "ADMIN"}
                    value={selectedExportCase.id}
                    onChange={setExportCaseId}
                    options={cases.map((c) => ({
                      value: c.id,
                      label: `${c.crimeNumber} — ${c.title}`,
                    }))}
                    aria-label="Select case for privacy-safe export"
                  />
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full sm:w-auto"
                  disabled={role !== "ADMIN"}
                  icon={<Lock className="h-3.5 w-3.5" />}
                  onClick={() => onExportAnonymizedCase(selectedExportCase.id)}
                >
                  Export Privacy-Safe File
                </Button>
              </div>
            </div>
            {role !== "ADMIN" && (
              <div className="k-callout k-callout-warn mt-3">
                <span>
                  Switch to <strong>Admin</strong> in the top-right menu to enable log downloads and privacy-safe exports.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hash-Chained Append-Only Activity Log */}
      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--ok)]" />
            Activity Log · {auditLog.length} Entries
          </span>
          <span
            className={chainValid ? "k-badge k-badge-ok" : "k-badge k-badge-crit"}
            title="Every entry is linked by a SHA-256 cryptographic seal to prevent tampering"
          >
            <CheckCircle2 className="h-3 w-3" />
            {chainValid ? "Tamper-Proof Verified · 0 Altered" : "Verification Mismatch"}
          </span>
        </div>

        {/* Mobile Card View */}
        <div className="max-h-[460px] divide-y divide-[var(--border)] overflow-y-auto md:hidden">
          {[...auditLog].reverse().map((entry) => (
            <div key={`m-${entry.id}`} className="space-y-1.5 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[var(--info)]">
                  #{entry.sequence} · {ACTION_LABELS[entry.action] || entry.action}
                </span>
                <span
                  className={
                    entry.role === "ADMIN"
                      ? "k-badge k-badge-violet"
                      : "k-badge k-badge-accent"
                  }
                >
                  {entry.role === "ADMIN" ? "Admin" : "Officer"}
                </span>
              </div>
              <div className="break-words text-[var(--text-primary)]">{entry.details}</div>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--text-muted)]">
                <span>{entry.username} · {entry.timestamp}</span>
                <span className="font-mono text-[10px] text-[var(--ok)]" title={`Seal: ${entry.entryHash}`}>
                  Seal {shortHash(entry.entryHash)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="table-scroll hidden max-h-[430px] overflow-auto md:block">
          <table className="k-table">
            <thead className="sticky top-0 z-10">
              <tr>
                <th>#</th>
                <th>Time (IST)</th>
                <th>User / Role</th>
                <th>Activity</th>
                <th>Details</th>
                <th>Integrity Seal</th>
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
                      {entry.role === "ADMIN" ? "Admin" : "Officer"}
                    </span>
                  </td>
                  <td className="font-semibold text-[var(--info)]">
                    {ACTION_LABELS[entry.action] || entry.action}
                  </td>
                  <td className="min-w-[12rem] text-[var(--text-primary)]">
                    <div className="break-words">{entry.details}</div>
                    {(entry.sourceRef || entry.modelVersion) && (
                      <div className="mt-0.5 break-all font-mono text-[10px] text-[var(--text-muted)]">
                        {entry.sourceRef ? `File/Ref: ${entry.sourceRef}` : ""}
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
