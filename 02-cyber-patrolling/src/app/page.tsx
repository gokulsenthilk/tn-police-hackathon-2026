"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState, Panel, RiskBadge, ScoreMeter } from "@/components/AppShell";

interface Summary { batch: { filename: string; acceptedCount: number; fileSha256: string } | null; indicatorCount: number; recordCount: number; pendingVerification: number; criticalCount: number; highCount: number; notices: number; alerts: number; patrolCompletedAt: string | null; }
type Row = { id: string; domain: string; risk: { riskLevel: string; riskScore: number; fraudType: string }; review: { verification: string } };

const STEPS = [
  { n: "01", t: "Ingest NCRP export", d: "Load the synthetic TN batch or upload CSV / XLSX with SHA-256 integrity.", href: "/intake", cta: "Open intake" },
  { n: "02", t: "Run agentic patrol", d: "Orchestrator delegates to six specialist agents — watch the live feed.", href: "/patrol", cta: "Run patrol" },
  { n: "03", t: "Verify & draft notice", d: "Officer confirms flags, then the Section 79(3)(b) draft unlocks.", href: "/queue", cta: "Open queue" },
];

export default function CommandPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [records, setRecords] = useState<Row[]>([]);
  useEffect(() => { void Promise.all([fetch("/api/state").then((r) => r.json()), fetch("/api/queue").then((r) => r.json())]).then(([s, q]) => { setSummary(s); setRecords(q.records.slice(0, 6)); }); }, []);
  const started = (summary?.recordCount ?? 0) > 0 || !!summary?.batch;
  const stats = [
    { label: "Complaints in batch", value: summary?.batch?.acceptedCount ?? 0, sub: summary?.batch ? summary.batch.filename : "No batch loaded", accent: "#3fd2ea" },
    { label: "Indicators extracted", value: summary?.indicatorCount ?? 0, sub: "URLs · UPI · handles · phones", accent: "#e8b34b" },
    { label: "Websites scored", value: summary?.recordCount ?? 0, sub: summary?.patrolCompletedAt ? "Patrol complete" : "Awaiting patrol", accent: "#a78bfa" },
    { label: "Pending verification", value: summary?.pendingVerification ?? 0, sub: "Officer action required", accent: "#fb923c" },
    { label: "Critical / High", value: `${summary?.criticalCount ?? 0} / ${summary?.highCount ?? 0}`, sub: "Prioritise these first", accent: "#fb4d5e" },
    { label: "Draft notices", value: summary?.notices ?? 0, sub: `${summary?.alerts ?? 0} monitoring alerts`, accent: "#34d399" },
  ];
  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="card relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[rgba(63,210,234,.12)] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-[rgba(232,179,75,.10)] blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <p className="eyebrow">TN Police Hackathon 2026 · Track 2 · Cyber Crime Wing</p>
            <h2 className="mt-3 text-[36px] font-extrabold leading-[1.04] tracking-tight sm:text-[44px]">Cyber patrolling,<br /><span className="bg-[linear-gradient(90deg,#ffd479,#e8b34b_45%,#3fd2ea)] bg-clip-text text-transparent">run by agents. Decided by officers.</span></h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">Ingest the daily NCRP export, let specialist agents extract, correlate, inspect, enrich and score every suspect website — then keep each classification behind a mandatory officer verification gate.</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link href="/intake" className="btn-primary">Start with NCRP intake →</Link>
              <Link href="/patrol" className="btn-ghost">◎ Watch live patrol</Link>
              <Link href="/queue" className="btn-ghost">Triage queue</Link>
            </div>
          </div>
          <div className="grid shrink-0 grid-cols-2 gap-2.5">
            {[["6", "Specialist agents"], ["16", "Payment red flags"], ["79(3)(b)", "Draft notices"], ["100%", "Human-gated"]].map(([v, l]) => (
              <div key={l} className="rounded-2xl border border-[var(--line)] bg-[#071426]/80 px-4 py-3.5 text-center"><p className="mono text-lg font-extrabold text-[var(--brass2)]">{v}</p><p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--faint)]">{l}</p></div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="card card-hover p-5">
            <div className="flex items-center justify-between"><p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--faint)]">{s.label}</p><span className="h-2 w-2 rounded-full" style={{ background: s.accent, boxShadow: `0 0 10px ${s.accent}` }} /></div>
            <p className="mono mt-3 text-[34px] font-extrabold leading-none">{s.value}</p>
            <p className="mt-2 truncate text-xs text-[var(--muted)]">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_.85fr]">
        <Panel title="Judge demo — three steps" subtitle="The full story in under three minutes.">
          <ol className="space-y-3">
            {STEPS.map((s, i) => (
              <li key={s.n} className="flex gap-4 rounded-2xl border border-[var(--line)] bg-[#08182e]/70 p-4">
                <span className={`mono grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-extrabold ${started && i === 0 ? "bg-[rgba(52,211,153,.15)] text-[#7ce7bd]" : "bg-[#122a4a] text-[var(--brass2)]"}`}>{started && i === 0 ? "✓" : s.n}</span>
                <div className="min-w-0 flex-1"><p className="font-bold">{s.t}</p><p className="mt-0.5 text-sm leading-relaxed text-[var(--muted)]">{s.d}</p></div>
                <Link href={s.href} className="btn-ghost shrink-0 self-center !px-3 !py-1.5 !text-xs">{s.cta} →</Link>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">{["Passive sandbox only", "SHA-256 evidence hashes", "Explainable weighted scoring", "Append-only audit chain"].map((t) => <span key={t} className="chip">✓ {t}</span>)}</div>
        </Panel>

        <Panel title="Highest-risk queue" subtitle="Top scored websites awaiting officer review." action={<Link href="/queue" className="btn-ghost !px-3 !py-1.5 !text-xs">View all →</Link>}>
          {records.length === 0 ? <EmptyState title="No scored websites yet" text="Load the synthetic NCRP batch, then run the agentic patrol to populate this queue." action={<Link href="/intake" className="btn-primary !py-2">Load a batch</Link>} /> : (
            <ul className="divide-y divide-[rgba(30,58,92,.6)]">
              {records.map((r, i) => (
                <li key={r.id}><Link href={`/queue/${encodeURIComponent(r.id)}`} className="group flex items-center gap-3 py-3">
                  <span className="mono w-6 text-center text-xs font-extrabold text-[var(--faint)]">{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-[#bfeaf5] group-hover:underline">{r.domain}</span><span className="block truncate text-[11px] text-[var(--faint)]">{r.risk.fraudType} · {r.review.verification}</span></span>
                  <span className="w-28 shrink-0"><ScoreMeter score={r.risk.riskScore} level={r.risk.riskLevel} /></span>
                  <RiskBadge level={r.risk.riskLevel} />
                </Link></li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
