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
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" />
            Agent 4 — Suspect Dossiers &amp; SHA-256 Evidence Preservation
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Unified evidence-linked intelligence dossiers. Treated as investigative intelligence only
            — not conclusive identification without statutory KYC/CDR verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => handleExport("html")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950"
          >
            <Download className="w-3.5 h-3.5" /> Export DRAFT HTML Dossier
          </button>
          <button
            onClick={() => handleExport("json")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2 text-xs font-semibold text-white"
          >
            <FileCode2 className="w-3.5 h-3.5 text-cyan-400" /> JSON Bundle
          </button>
          <button
            onClick={() => handleExport("csv")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2 text-xs font-semibold text-white"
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
          <div className="font-mono-code text-[11px] text-slate-300 break-all">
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
                ? "border-amber-500/60 bg-amber-500/15 text-amber-200"
                : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700"
            }`}
          >
            {p.dossierCode} · {p.primaryAlias}
          </button>
        ))}
      </div>

      {/* Active Dossier Card */}
      <div className="rounded-2xl border border-slate-800 bg-[#0c1425] p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono-code text-xs text-amber-400 font-bold">
                {profile.dossierCode}
              </span>
              <span className="rounded-full bg-amber-500/15 border border-amber-500/40 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200">
                Verification: {profile.verificationStatus}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white">{profile.primaryAlias}</h2>
            <div className="text-xs text-slate-400">
              Cases: {profile.caseRefs.join(", ")} · Updated: {formatIstTime(profile.updatedAt)}
            </div>
          </div>

          <div className="rounded-xl bg-slate-900 border border-amber-500/40 px-5 py-3 text-center">
            <div className="text-2xl font-extrabold text-amber-400">
              {profile.confidenceScore}%
            </div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Lead Confidence
            </div>
          </div>
        </div>

        {/* TTP Tags & Platforms */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="space-y-2">
            <div className="font-semibold uppercase tracking-wider text-slate-400">
              Platforms &amp; Known Aliases
            </div>
            <div className="flex flex-wrap gap-1.5">
              {profile.platforms.map((pl, idx) => (
                <span
                  key={idx}
                  className="rounded-md bg-slate-900 border border-slate-700 px-2.5 py-1 font-mono-code text-cyan-300"
                >
                  {pl.platform}: {pl.handle}
                </span>
              ))}
            </div>
            <div className="text-slate-300 pt-1">
              <strong>Aliases:</strong> {profile.knownAliases.join(" · ")}
            </div>
            <div className="text-slate-300">
              <strong>Claimed Locations:</strong> {profile.claimedLocations.join(", ")}
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-semibold uppercase tracking-wider text-slate-400">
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
            <ul className="list-disc pl-4 space-y-1 text-slate-300">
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
            <ul className="list-disc pl-4 space-y-1 text-slate-300">
              {profile.recommendedFollowUp.map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Linked Indicators Table */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Evidence-Linked Indicators ({relatedIndicators.length})
          </div>
          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900 text-slate-400">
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
                  <tr key={ind.id} className="bg-slate-950/50">
                    <td className="px-3 py-2 uppercase text-[10px] font-bold text-cyan-300">
                      {ind.type}
                    </td>
                    <td className="px-3 py-2 font-mono-code text-white">{ind.value}</td>
                    <td className="px-3 py-2 text-slate-300">{ind.sourcePlatform}</td>
                    <td className="px-3 py-2 text-amber-300">{ind.verification}</td>
                    <td className="px-3 py-2 text-slate-400 max-w-xs truncate">
                      {ind.sourceExcerpt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Officer Verification & Remarks */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3 text-xs">
          <div className="font-semibold text-amber-300">
            Investigator Verification &amp; Remarks
          </div>
          <div className="flex flex-wrap gap-3">
            <select
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value as VerificationState)}
              className="rounded-md bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
            >
              <option value="Pending">Pending Verification</option>
              <option value="Accepted">Accepted as Investigative Lead</option>
              <option value="Rejected">Rejected / False Positive</option>
            </select>
            <input
              type="text"
              value={remarksDraft}
              onChange={(e) => setRemarksDraft(e.target.value)}
              className="flex-1 min-w-[240px] rounded-md bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white"
            />
            <button
              onClick={() => updateProfileRemarks(profile.id, statusDraft, remarksDraft)}
              className="rounded-md bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white"
            >
              Save Verification
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
