"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EmptyState, HashChip, PageHeader, Panel } from "@/components/AppShell";
import { Button } from "@/components/ui";
import { IS_STATIC_EXPORT, apiFetch, downloadDemoCsv } from "@/lib/client-api";

interface Batch { filename: string; fileSha256: string; ingestedAt: string; source: string; accepted: Array<{ complaintId: string; district: string; category: string; crimeAdditionalInfo: string; amountInr: number }>; rejected: Array<{ rowNumber: number; reason: string }>; duplicates: Array<{ rowNumber: number; complaintId: string; reason: string }>; }

export default function IntakePage() {
  const [batch, setBatch] = useState<Batch | null>(null);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { void apiFetch("/api/state").then((r) => r.json()).then((s) => setBatch(s.batch)); }, []);
  async function loadSample() { setBusy(true); setError(""); const res = await apiFetch("/api/intake/sample", { method: "POST" }); setBatch(await res.json()); setBusy(false); }
  async function upload(file: File) { setBusy(true); setError(""); const form = new FormData(); form.set("file", file); const res = await apiFetch("/api/intake/upload", { method: "POST", body: form }); const data = await res.json(); if (!res.ok) setError(data.error ?? "Upload failed"); else setBatch(data); setBusy(false); }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Step 01 · Daily intake" title="NCRP daily export intake" description="Pre-loaded synthetic Tamil Nadu complaints, plus real CSV / XLSX upload with SHA-256 file hashing, duplicate-row detection and rejected-row reporting. Demo data only." action={<Link href="/patrol" className="btn-primary">Continue to patrol →</Link>} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Synthetic TN batch" subtitle="Fourteen labelled complaints: fake investments, look-alike bank & government portals, UPI / QR mule checkouts, task & job scams.">
          <div className="flex flex-wrap gap-2">{["Fake investment", "Look-alike bank", "Govt portal clone", "UPI / QR mule", "Task & job scam"].map((t) => <span key={t} className="chip">{t}</span>)}</div>
          <Button variant="primary" className="mt-5 w-full sm:w-auto" disabled={busy} loading={busy} onClick={() => void loadSample()}>{busy ? "Loading…" : "▤ Load synthetic NCRP batch"}</Button>
        </Panel>

        <Panel title="Upload CSV / XLSX" subtitle="Download the demo file to exercise hashing, a duplicate Complaint ID, a rejected empty row, and one extra uploaded complaint. Max 2 MB.">
          <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files?.[0]; if (f) void upload(f); }}
            className={`grid place-items-center rounded-xl border-2 border-dashed px-5 py-7 text-center transition ${drag ? "border-[var(--cyan)] bg-[rgba(63,210,234,.08)]" : "border-[var(--line2)] bg-[var(--surface-inset)]"}`}>
            <p className="text-2xl text-[var(--cyan)]">⇪</p>
            <p className="mt-2 text-sm font-bold">Drop your NCRP export here</p>
            <p className="mt-1 text-xs text-[var(--muted)]">or</p>
            <div className="mt-3 flex w-full flex-col justify-center gap-2.5 min-[420px]:flex-row min-[420px]:flex-wrap">
              <Button variant="outline" className="w-full min-[420px]:w-auto" disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? "Processing…" : "Choose file"}</Button>
              {IS_STATIC_EXPORT ? (
                <Button variant="outline" className="w-full min-[420px]:w-auto" onClick={downloadDemoCsv}>↓ Download demo CSV</Button>
              ) : (
                <a href="/api/intake/template" className="btn-ghost w-full justify-center !py-2 min-[420px]:w-auto">↓ Download demo CSV</a>
              )}
            </div>
            <input ref={fileRef} type="file" accept=".csv,.xlsx,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
          </div>
          {error && <p className="mt-3 rounded-xl border border-[rgba(251,77,94,.45)] bg-[rgba(251,77,94,.1)] px-3.5 py-2.5 text-sm text-[var(--crit)]">{error}</p>}
        </Panel>
      </div>

      {!batch ? <EmptyState title="No batch ingested yet" text="Load the synthetic batch or upload an export. The file hash, accepted rows, duplicates and rejected rows will appear here." /> : (
        <>
          <Panel title="Intake integrity" subtitle="Every file is hashed before a single row is trusted." action={<HashChip value={batch.fileSha256} />}>
            <div className="grid gap-3 sm:grid-cols-3">
              {[["File", batch.filename], ["Ingested", new Date(batch.ingestedAt).toLocaleString("en-IN")], ["Source", batch.source === "sample" ? "Synthetic demo batch" : "Uploaded file"]].map(([k, v]) => (
                <div key={k} className="min-w-0 rounded-xl border border-[var(--line)] bg-[var(--surface-inset)] p-4"><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--faint)]">{k}</p><p className="mono mt-1.5 break-anywhere text-sm font-bold" title={v}>{v}</p></div>
              ))}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[["Accepted rows", batch.accepted.length, "var(--ok)"], ["Rejected rows", batch.rejected.length, "var(--crit)"], ["Duplicate rows", batch.duplicates.length, "var(--med)"]].map(([k, v, c]) => (
                <div key={String(k)} className="flex min-w-0 items-center gap-3 rounded-xl border border-[var(--line)] p-4"><span className="mono shrink-0 text-3xl font-extrabold" style={{ color: String(c) }}>{v}</span><span className="min-w-0 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">{k}</span></div>
              ))}
            </div>
          </Panel>

          {(batch.rejected.length > 0 || batch.duplicates.length > 0) && (
            <Panel title="Rejected & duplicate rows" subtitle="Nothing is silently dropped — every excluded row carries a reason.">
              <ul className="space-y-2">
                {batch.rejected.map((r) => <li key={`r-${r.rowNumber}`} className="flex flex-wrap gap-3 rounded-xl border border-[rgba(251,77,94,.35)] bg-[rgba(251,77,94,.07)] px-3.5 py-2.5 text-sm"><span className="chip shrink-0 !border-[rgba(251,77,94,.4)] !text-[var(--crit)]">Row {r.rowNumber} · Rejected</span><span className="min-w-0 break-words">{r.reason}</span></li>)}
                {batch.duplicates.map((r) => <li key={`d-${r.rowNumber}`} className="flex flex-wrap gap-3 rounded-xl border border-[rgba(245,197,66,.35)] bg-[rgba(245,197,66,.06)] px-3.5 py-2.5 text-sm"><span className="chip shrink-0 !border-[rgba(245,197,66,.4)] !text-[var(--med)]">Row {r.rowNumber} · Duplicate</span><span className="mono text-xs">{r.complaintId}</span><span className="min-w-0 break-words">{r.reason}</span></li>)}
              </ul>
            </Panel>
          )}

          <Panel title={`Accepted complaints · ${batch.accepted.length}`} subtitle="These narratives feed indicator extraction in the patrol." action={<Link href="/patrol" className="btn-primary !py-2">Run patrol →</Link>}>
            <div className="desktop-table table-wrap max-h-[520px] overflow-y-auto"><table className="k"><thead><tr><th>Complaint</th><th>District</th><th>Category</th><th>Amount</th><th>Crime Additional Information</th></tr></thead>
              <tbody>{batch.accepted.map((r) => (<tr key={r.complaintId}><td className="mono whitespace-nowrap text-xs font-bold text-[var(--cyan)]">{r.complaintId}</td><td className="whitespace-nowrap">{r.district}</td><td>{r.category}</td><td className="mono whitespace-nowrap font-bold">₹{r.amountInr.toLocaleString("en-IN")}</td><td className="max-w-xl text-[var(--muted)]">{r.crimeAdditionalInfo}</td></tr>))}</tbody></table></div>
            <ul className="mobile-card-list">
              {batch.accepted.map((r) => (
                <li key={r.complaintId} className="rounded-xl border border-[var(--line)] bg-[var(--surface-inset)] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="mono text-xs font-bold text-[var(--cyan)]">{r.complaintId}</p>
                    <p className="mono text-sm font-bold">₹{r.amountInr.toLocaleString("en-IN")}</p>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold">{r.category}</p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">{r.district}</p>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{r.crimeAdditionalInfo}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </>
      )}
    </div>
  );
}
