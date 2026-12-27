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
import { Button, ButtonGroup, Input, SearchableSelect } from "@/components/ui";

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
    <div className="min-w-0 space-y-4">
      <div className="k-panel flex flex-col gap-4 px-4 py-4 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between sm:px-5">
        <div className="min-w-0 flex-1">
          <div className="k-section-eyebrow flex-wrap">
            <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Suspect Profiles &amp; Tamper-Proof Exports</span>
            <span className="text-[var(--border-strong)]">·</span>
            <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
              சந்தேக நபர் அறிக்கை
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            Unified evidence-linked suspect dossiers marked DRAFT and sealed with SHA-256. Treated as investigative intelligence only until verified with official KYC/CDR records.
          </p>
        </div>

        <ButtonGroup className="w-full lg:w-auto">
          <Button variant="primary" icon={<Download className="w-3.5 h-3.5" />} onClick={() => handleExport("html")}>
            Download DRAFT HTML
          </Button>
          <Button variant="ghost" icon={<FileCode2 className="w-3.5 h-3.5" />} onClick={() => handleExport("json")}>
            JSON Bundle
          </Button>
          <Button variant="ghost" icon={<FileSpreadsheet className="w-3.5 h-3.5" />} onClick={() => handleExport("csv")}>
            CSV Indicators
          </Button>
        </ButtonGroup>
      </div>

      {lastExport && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-4 text-xs">
          <div className="flex min-w-0 items-center gap-2 font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="break-anywhere">Exported {lastExport.filename} (Watermarked DRAFT)</span>
          </div>
          <div className="break-anywhere font-mono-code text-[11px] text-[var(--text-secondary)]">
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
            className={`min-h-11 w-full rounded-lg border px-4 py-2 text-left text-xs font-semibold transition sm:w-auto ${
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
      <div className="min-w-0 space-y-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-code text-xs font-bold text-amber-400">
                {profile.dossierCode}
              </span>
              <span className="rounded-full border border-amber-500/40 bg-[var(--accent)]/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200">
                Verification: {profile.verificationStatus}
              </span>
            </div>
            <h2 className="text-lg font-bold text-[var(--text-primary)] sm:text-xl">{profile.primaryAlias}</h2>
            <div className="text-xs text-[var(--text-secondary)]">
              Cases: {profile.caseRefs.join(", ")} · Updated: {formatIstTime(profile.updatedAt)}
            </div>
          </div>

          <div className="w-full rounded-xl border border-amber-500/40 bg-[var(--surface)] px-5 py-3 text-center sm:w-auto">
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
                  className="break-anywhere rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 font-mono-code text-cyan-300"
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
          <div className="space-y-2 md:hidden">
            {relatedIndicators.map((ind) => (
              <div key={ind.id} className="min-w-0 space-y-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase text-cyan-300">{ind.type}</span>
                  <span className="text-amber-300">{ind.verification}</span>
                </div>
                <div className="break-anywhere font-mono-code text-[var(--text-primary)]">{ind.value}</div>
                <div className="text-[var(--text-secondary)]">{ind.sourcePlatform}</div>
                <div className="text-[var(--text-secondary)]">{ind.sourceExcerpt}</div>
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto rounded-lg border border-[var(--border)] md:block">
            <table className="w-full min-w-[640px] text-left text-xs">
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
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <SearchableSelect
              fullWidth={false}
              className="w-full min-w-0 sm:min-w-[240px] sm:w-auto"
              value={statusDraft}
              onChange={setStatusDraft}
              options={[
                { value: "Pending", label: "Pending Verification" },
                { value: "Accepted", label: "Accepted as Investigative Lead" },
                { value: "Rejected", label: "Rejected / False Positive" },
              ]}
              aria-label="Verification status"
            />
            <Input
              type="text"
              value={remarksDraft}
              onChange={(e) => setRemarksDraft(e.target.value)}
              className="min-w-0 flex-1 sm:min-w-[240px]"
            />
            <Button className="w-full sm:w-auto" variant="primary" onClick={() => updateProfileRemarks(profile.id, statusDraft, remarksDraft)}>
              Save Verification
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
