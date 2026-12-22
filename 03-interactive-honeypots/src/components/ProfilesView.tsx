"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  ShieldAlert,
} from "lucide-react";
import { formatIstTime } from "@/lib/crypto";
import { useAppState } from "@/lib/store";
import { VerificationState } from "@/lib/types";

export function ProfilesView() {
  const { profiles, indicators, updateProfileRemarks, exportEvidencePackage } = useAppState();
  const [selectedId, setSelectedId] = useState(profiles[0]?.id ?? "");
  const [lastExport, setLastExport] = useState<{ sha256: string; filename: string } | null>(null);

  const profile = profiles.find((p) => p.id === selectedId) ?? profiles[0];
  const [remarksDraft, setRemarksDraft] = useState(profile?.officerRemarks ?? "");
  const [statusDraft, setStatusDraft] = useState<VerificationState>(
    profile?.verificationStatus ?? "Pending"
  );

  if (!profile) return null;

  const relatedIndicators = indicators.filter(
    (i) => profile.indicatorIds.includes(i.id) || profile.caseRefs.includes(i.caseRef)
  );

  const handleExport = async (format: "json" | "csv" | "html") => {
    const res = await exportEvidencePackage(profile.id, format);
    setLastExport(res);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" />
            Agent 4 — Suspect Dossiers &amp; SHA-256 Evidence Preservation
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Unified evidence-linked intelligence dossiers. Treated as investigative intelligence only
            — not conclusive identification without statutory KYC/CDR verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleExport("html")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)]"
          >
            <Download className="w-3.5 h-3.5" /> Export DRAFT HTML Dossier
          </button>
          <button
            onClick={() => handleExport("json")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-hover)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            <FileCode2 className="w-3.5 h-3.5 text-cyan-400" /> JSON Bundle
          </button>
          <button
            onClick={() => handleExport("csv")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-hover)] hover:bg-[var(--surface-hover)] border border-[var(--border-strong)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" /> CSV Indicators
          </button>
        </div>
      </div>

      {lastExport && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-4 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-emerald-300 font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            Exported {lastExport.filename} (Watermarked DRAFT)
          </div>
          <div className="font-mono-code text-[11px] text-[var(--text-secondary)] break-all">
            SHA-256: {lastExport.sha256}
          </div>
        </div>
      )}

      {/* Dossier Selector */}
      <div className="flex flex-wrap gap-2">
        {profiles.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              setSelectedId(p.id);
              setRemarksDraft(p.officerRemarks);
              setStatusDraft(p.verificationStatus);
            }}
            className={`rounded-lg border px-4 py-2 text-xs font-semibold transition ${
              p.id === profile.id
                ? "border-amber-500/60 bg-[var(--accent)]/15 text-amber-200"
                : "border-[var(--border)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
            }`}
          >
            {p.dossierCode} · {p.primaryAlias}
          </button>
        ))}
      </div>

      {/* Active Dossier Card */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono-code text-xs text-amber-400 font-bold">
                {profile.dossierCode}
              </span>
              <span className="rounded-full bg-[var(--accent)]/15 border border-amber-500/40 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200">
                Verification: {profile.verificationStatus}
              </span>
            </div>
            <h2 className="text-xl font-bold text-[var(--text-primary)]">{profile.primaryAlias}</h2>
            <div className="text-xs text-[var(--text-secondary)]">
              Cases: {profile.caseRefs.join(", ")} · Updated: {formatIstTime(profile.updatedAt)}
            </div>
          </div>

          <div className="rounded-xl bg-[var(--surface)] border border-amber-500/40 px-5 py-3 text-center">
            <div className="text-2xl font-extrabold text-amber-400">
              {profile.confidenceScore}%
            </div>
            <div className="text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
              Lead Confidence
            </div>
          </div>
        </div>

        {/* TTP Tags & Platforms */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="space-y-2">
            <div className="font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Platforms &amp; Known Aliases
            </div>
            <div className="flex flex-wrap gap-1.5">
              {profile.platforms.map((pl, idx) => (
                <span
                  key={idx}
                  className="rounded-md bg-[var(--surface)] border border-[var(--border-strong)] px-2.5 py-1 font-mono-code text-cyan-300"
                >
                  {pl.platform}: {pl.handle}
                </span>
              ))}
            </div>
            <div className="text-[var(--text-secondary)] pt-1">
              <strong>Aliases:</strong> {profile.knownAliases.join(" · ")}
            </div>
            <div className="text-[var(--text-secondary)]">
              <strong>Claimed Locations:</strong> {profile.claimedLocations.join(", ")}
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Modus Operandi &amp; TTP Tags
            </div>
            <div className="flex flex-wrap gap-1.5">
              {profile.ttpTags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-violet-500/15 border border-violet-500/40 px-2.5 py-1 text-[11px] text-violet-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Contradictions & Recommended Follow-Up */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-4 space-y-2">
            <div className="font-semibold text-rose-300 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" /> Contradictions &amp; Unresolved Questions
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[var(--text-secondary)]">
              {profile.contradictions.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
              {profile.unresolvedQuestions.map((q, i) => (
                <li key={`q-${i}`} className="text-amber-200/90">
                  {q}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-4 space-y-2">
            <div className="font-semibold text-emerald-300">
              Recommended Statutory Follow-Up
            </div>
            <ul className="list-disc pl-4 space-y-1 text-[var(--text-secondary)]">
              {profile.recommendedFollowUp.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Linked Indicators Table */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Evidence-Linked Indicators ({relatedIndicators.length})
          </div>
          <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--surface)] text-[var(--text-secondary)]">
                <tr>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Value</th>
                  <th className="px-3 py-2">Platform</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Source Excerpt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {relatedIndicators.map((ind) => (
                  <tr key={ind.id} className="bg-[var(--bg)]/50">
                    <td className="px-3 py-2 uppercase text-[10px] font-bold text-cyan-300">
                      {ind.type}
                    </td>
                    <td className="px-3 py-2 font-mono-code text-[var(--text-primary)]">{ind.value}</td>
                    <td className="px-3 py-2 text-[var(--text-secondary)]">{ind.sourcePlatform}</td>
                    <td className="px-3 py-2 text-amber-300">{ind.verification}</td>
                    <td className="px-3 py-2 text-[var(--text-secondary)] max-w-xs truncate">
                      {ind.sourceExcerpt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Officer Verification & Remarks */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-inset)] p-4 space-y-3 text-xs">
          <div className="font-semibold text-amber-300">
            Investigator Verification &amp; Remarks
          </div>
          <div className="flex flex-wrap gap-3">
            <select
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value as VerificationState)}
              className="rounded-md bg-[var(--bg)] border border-[var(--border-strong)] px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value="Pending">Pending Verification</option>
              <option value="Accepted">Accepted as Investigative Lead</option>
              <option value="Rejected">Rejected / False Positive</option>
            </select>
            <input
              type="text"
              value={remarksDraft}
              onChange={(e) => setRemarksDraft(e.target.value)}
              className="flex-1 min-w-[240px] rounded-md bg-[var(--bg)] border border-[var(--border-strong)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <button
              onClick={() => updateProfileRemarks(profile.id, statusDraft, remarksDraft)}
              className="rounded-md bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
            >
              Save Verification
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
