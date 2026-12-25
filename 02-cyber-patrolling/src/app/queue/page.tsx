"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { EmptyState, PageHeader, Panel, RiskBadge, ScoreMeter, StatusBadge } from "@/components/AppShell";
import { Button, SearchableSelect, SearchInput } from "@/components/ui";
import { IS_STATIC_EXPORT, apiFetch, detailHref, downloadTriageCsv } from "@/lib/client-api";

interface Row { id: string; complaintId: string; domain: string; url: string; primaryStatus: string; risk: { riskScore: number; riskLevel: string; fraudType: string }; review: { verification: string }; payment: { paymentRiskPct: number }; }

export default function QueuePage() {
  const [records, setRecords] = useState<Row[]>([]);
  const [query, setQuery] = useState(""); const [risk, setRisk] = useState("All"); const [status, setStatus] = useState("All"); const [verification, setVerification] = useState("All");
  useEffect(() => { void apiFetch("/api/queue").then((r) => r.json()).then((d) => setRecords(d.records ?? [])); }, []);
  const filtered = useMemo(() => records.filter((r) => {
    const hay = `${r.domain} ${r.complaintId} ${r.risk.fraudType} ${r.url}`.toLowerCase();
    return (!query || hay.includes(query.toLowerCase())) && (risk === "All" || r.risk.riskLevel === risk) && (status === "All" || r.primaryStatus === status) && (verification === "All" || r.review.verification === verification);
  }), [records, query, risk, status, verification]);
  const counts = useMemo(() => ({ Critical: records.filter((r) => r.risk.riskLevel === "Critical").length, High: records.filter((r) => r.risk.riskLevel === "High").length, Pending: records.filter((r) => r.review.verification === "Pending").length }), [records]);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Step 03 · Triage" title="Prioritised triage queue" description="Sorted by weighted risk score, highest first. AI labels remain recommendations until an officer verifies them — click any domain for the full evidence record."
        action={IS_STATIC_EXPORT ? <button onClick={downloadTriageCsv} className="btn-ghost w-full sm:w-auto">↓ Export CSV</button> : <a href="/api/export" className="btn-ghost w-full justify-center sm:w-auto">↓ Export CSV</a>} />

      <div className="grid gap-3 min-[420px]:grid-cols-3">
        {[["Total scored", records.length, "var(--cyan)"], ["Critical", counts.Critical, "var(--crit)"], ["High", counts.High, "var(--high)"]].map(([l, v, c]) => (
          <button key={String(l)} onClick={() => setRisk(l === "Total scored" ? "All" : String(l))} className="card card-hover min-h-11 p-4 text-left"><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--faint)]">{l}</p><p className="mono mt-1.5 text-3xl font-extrabold" style={{ color: String(c) }}>{v}</p></button>
        ))}
      </div>
      <p className="-mt-3 text-xs text-[var(--muted)]">{counts.Pending} records pending officer verification · click a count card to filter by that tier.</p>

      <Panel>
        <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap">
          <SearchInput value={query} onChange={setQuery} placeholder="Search domain, complaint, category…" className="w-full min-w-0 lg:min-w-[220px] lg:flex-1" />
          <SearchableSelect fullWidth={false} className="w-full min-w-0 lg:w-auto lg:min-w-[160px]" value={risk} onChange={setRisk} options={[{ value: "All", label: "All risk tiers" }, { value: "Critical", label: "Critical", dot: "var(--crit)" }, { value: "High", label: "High", dot: "var(--high)" }, { value: "Medium", label: "Medium", dot: "var(--med)" }, { value: "Low", label: "Low", dot: "var(--low)" }]} aria-label="Risk tier" />
          <SearchableSelect fullWidth={false} className="w-full min-w-0 lg:w-auto lg:min-w-[180px]" value={status} onChange={setStatus} options={["All", "New", "Previously Reported", "Blacklisted", "Under Monitoring", "Previously Actioned", "Whitelisted"].map((i) => ({ value: i, label: i === "All" ? "All intel statuses" : i }))} aria-label="Intel status" />
          <SearchableSelect fullWidth={false} className="w-full min-w-0 lg:w-auto lg:min-w-[170px]" value={verification} onChange={setVerification} options={[{ value: "All", label: "All verifications" }, { value: "Pending", label: "Pending" }, { value: "Confirmed", label: "Confirmed" }, { value: "Rejected", label: "Rejected" }]} aria-label="Verification" />
          {(query || risk !== "All" || status !== "All" || verification !== "All") && <Button variant="ghost" size="sm" className="w-full lg:w-auto" onClick={() => { setQuery(""); setRisk("All"); setStatus("All"); setVerification("All"); }}>Clear</Button>}
        </div>
        <p className="mt-3 text-xs text-[var(--faint)]">Showing <b className="text-[var(--text)]">{filtered.length}</b> of {records.length} records</p>
      </Panel>

      <Panel>
        {records.length === 0 ? <EmptyState title="Queue is empty" text="Run the agentic patrol after intake and scored websites will land here, highest risk first." action={<Link href="/patrol" className="btn-primary !py-2">Run patrol</Link>} />
        : filtered.length === 0 ? <EmptyState title="No matching records" text="No record matches that combination. Clear a filter to widen the queue." />
        : (
          <>
          <div className="desktop-table table-wrap max-h-[620px] overflow-y-auto"><table className="k"><thead><tr><th>Risk score</th><th>Domain</th><th>Complaint</th><th>Intel status</th><th>Fraud category</th><th>Payment risk</th><th>Verification</th></tr></thead>
            <tbody>{filtered.map((r) => (
              <tr key={r.id}>
                <td className="min-w-[118px]"><div className="flex items-center gap-2"><span className="mono text-[15px] font-extrabold">{r.risk.riskScore}</span><RiskBadge level={r.risk.riskLevel} /></div><div className="mt-1.5 w-[104px]"><ScoreMeter score={r.risk.riskScore} level={r.risk.riskLevel} showValue={false} /></div></td>
                <td><Link href={detailHref("queue", r.id)} className="font-bold text-[var(--cyan)] hover:underline">{r.domain}</Link><span className="block max-w-[210px] truncate text-[11px] text-[var(--faint)]">{r.url}</span></td>
                <td className="mono whitespace-nowrap text-[11px]">{r.complaintId}</td>
                <td><StatusBadge status={r.primaryStatus} /></td>
                <td className="min-w-[130px] text-[13px]">{r.risk.fraudType}</td>
                <td><span className={`mono font-extrabold ${r.payment.paymentRiskPct >= 60 ? "text-[var(--crit)]" : r.payment.paymentRiskPct >= 35 ? "text-[var(--high)]" : "text-[var(--muted)]"}`}>{r.payment.paymentRiskPct}%</span></td>
                <td><span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold ${r.review.verification === "Confirmed" ? "border-[rgba(52,211,153,.45)] bg-[rgba(52,211,153,.12)] text-[var(--ok)]" : r.review.verification === "Rejected" ? "border-[rgba(251,77,94,.45)] bg-[rgba(251,77,94,.12)] text-[var(--crit)]" : "border-[rgba(245,197,66,.4)] bg-[rgba(245,197,66,.1)] text-[var(--med)]"}`}>{r.review.verification === "Pending" ? "◷ Pending" : r.review.verification}</span></td>
              </tr>))}</tbody></table></div>
          <ul className="mobile-card-list">
            {filtered.map((r) => (
              <li key={r.id}>
                <Link href={detailHref("queue", r.id)} className="block rounded-xl border border-[var(--line)] bg-[var(--surface-inset)] p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="break-anywhere font-bold text-[var(--cyan)]">{r.domain}</p>
                      <p className="mono mt-0.5 break-anywhere text-[11px] text-[var(--faint)]">{r.url}</p>
                    </div>
                    <RiskBadge level={r.risk.riskLevel} />
                  </div>
                  <div className="mt-3"><ScoreMeter score={r.risk.riskScore} level={r.risk.riskLevel} /></div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <StatusBadge status={r.primaryStatus} />
                    <span className="chip">{r.risk.fraudType}</span>
                    <span className="chip mono">{r.complaintId}</span>
                    <span className={`chip mono ${r.payment.paymentRiskPct >= 60 ? "!text-[var(--crit)]" : r.payment.paymentRiskPct >= 35 ? "!text-[var(--high)]" : ""}`}>Pay {r.payment.paymentRiskPct}%</span>
                    <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold ${r.review.verification === "Confirmed" ? "border-[rgba(52,211,153,.45)] bg-[rgba(52,211,153,.12)] text-[var(--ok)]" : r.review.verification === "Rejected" ? "border-[rgba(251,77,94,.45)] bg-[rgba(251,77,94,.12)] text-[var(--crit)]" : "border-[rgba(245,197,66,.4)] bg-[rgba(245,197,66,.1)] text-[var(--med)]"}`}>{r.review.verification === "Pending" ? "◷ Pending" : r.review.verification}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          </>
        )}
      </Panel>
    </div>
  );
}
