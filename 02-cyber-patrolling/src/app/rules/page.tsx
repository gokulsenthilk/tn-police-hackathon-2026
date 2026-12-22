"use client";
import { useEffect, useState } from "react";
import { PageHeader, Panel } from "@/components/AppShell";
import type { ScoringConfig } from "@/lib/types";

export default function RulesPage() {
  const [scoring, setScoring] = useState<ScoringConfig | null>(null); const [message, setMessage] = useState("");
  useEffect(() => { void fetch("/api/rules").then((r) => r.json()).then((d: ScoringConfig) => setScoring(d)); }, []);
  if (!scoring) return <div className="card p-10 text-center text-sm text-[var(--muted)]">Loading scoring rules…</div>;
  async function save() { const res = await fetch("/api/rules", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(scoring) }); const d = (await res.json()) as { records: number }; setMessage(`Saved — recalculated ${d.records} records with the new weights.`); }
  const tiers = [{ k: "medium" as const, label: "Medium", color: "var(--med)", range: `${scoring.thresholds.medium}–${scoring.thresholds.high - 1}` }, { k: "high" as const, label: "High", color: "var(--high)", range: `${scoring.thresholds.high}–${scoring.thresholds.critical - 1}` }, { k: "critical" as const, label: "Critical", color: "var(--crit)", range: `${scoring.thresholds.critical}–100` }];
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Governance · Live configuration" title="Scoring rules & thresholds" description="Authorised staff can adjust weights and thresholds. Saving recalculates every scored record instantly — the change is written to the audit log."
        action={<button onClick={() => void save()} className="btn-primary">Save & recalculate</button>} />
      {message && <p className="rounded-xl border border-[rgba(52,211,153,.45)] bg-[rgba(52,211,153,.09)] px-4 py-3 text-sm text-[var(--ok)]">✓ {message}</p>}
      <Panel title="Risk formula" subtitle="Transparent by design — the same formula explains every score in the queue.">
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[var(--surface-inset)] px-5 py-4"><span className="mono text-lg font-extrabold text-[var(--brass2)]">Risk %</span><span className="text-[var(--faint)]">=</span><span className="mono text-sm">weighted triggered ÷ weighted applicable × 100</span><span className="chip ml-auto">Low 0–{scoring.thresholds.medium - 1}</span></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">{tiers.map((t) => (
          <label key={t.k} className="rounded-xl border p-4" style={{ borderColor: `${t.color}55`, background: `${t.color}0d` }}>
            <span className="flex items-center justify-between"><span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: t.color }}>{t.label}</span><span className="mono text-[11px] text-[var(--muted)]">{t.range}</span></span>
            <span className="mt-2.5 flex items-center gap-2 text-xs text-[var(--muted)]">starts at<input type="number" min={0} max={100} value={scoring.thresholds[t.k]} onChange={(e) => setScoring({ ...scoring, thresholds: { ...scoring.thresholds, [t.k]: Number(e.target.value) } })} className="input mono !w-20 !py-1.5 text-center font-bold" /></span>
          </label>))}
        </div>
      </Panel>
      <Panel title={`Website risk rules · ${scoring.rules.length}`} subtitle="Toggle a rule off or change its weight — disabled rules leave both sides of the formula.">
        <div className="space-y-2">{scoring.rules.map((rule, i) => (
          <div key={rule.id} className={`grid items-center gap-3 rounded-xl border px-3.5 py-3 text-sm md:grid-cols-[1fr_110px_90px] ${rule.enabled ? "border-[var(--line)] bg-[var(--surface-inset)]" : "border-[rgba(30,58,92,.5)] opacity-50"}`}>
            <div><p className="font-semibold">{rule.name}</p><p className="mt-0.5 text-[11px] text-[var(--muted)]">{rule.category} · {rule.description}</p></div>
            <span className="flex items-center gap-1.5"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-hover)]"><span className="block h-full bg-[var(--cyan)]" style={{ width: `${rule.weight * 10}%` }} /></span><input type="number" min={0} max={20} value={rule.weight} onChange={(e) => { const rules = [...scoring.rules]; rules[i] = { ...rule, weight: Number(e.target.value) }; setScoring({ ...scoring, rules }); }} className="input mono !w-16 !px-2 !py-1 text-center" /></span>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold"><input type="checkbox" className="h-4 w-4 accent-emerald-400" checked={rule.enabled} onChange={(e) => { const rules = [...scoring.rules]; rules[i] = { ...rule, enabled: e.target.checked }; setScoring({ ...scoring, rules }); }} />{rule.enabled ? "On" : "Off"}</label>
          </div>))}
        </div>
      </Panel>
      <Panel title={`Payment red-flag weights · ${scoring.paymentRules.length}`} subtitle="These sixteen weights drive the Payment Risk % on every record.">
        <div className="grid gap-2 lg:grid-cols-2">{scoring.paymentRules.map((rule, i) => (
          <div key={rule.id} className={`grid items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm md:grid-cols-[1fr_100px_70px] ${rule.enabled ? "border-[var(--line)] bg-[var(--surface-inset)]" : "border-[rgba(30,58,92,.5)] opacity-50"}`}>
            <p className="text-[13px] leading-snug"><span className="mono mr-1.5 text-[11px] text-[var(--brass)]">{rule.id.toUpperCase()}</span>{rule.name}</p>
            <span className="flex items-center gap-1.5"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-hover)]"><span className="block h-full bg-[#fb923c]" style={{ width: `${rule.weight * 10}%` }} /></span><input type="number" min={0} max={20} value={rule.weight} onChange={(e) => { const paymentRules = [...scoring.paymentRules]; paymentRules[i] = { ...rule, weight: Number(e.target.value) }; setScoring({ ...scoring, paymentRules }); }} className="input mono !w-14 !px-1.5 !py-1 text-center" /></span>
            <label className="flex cursor-pointer items-center gap-1.5 text-xs font-bold"><input type="checkbox" className="h-4 w-4 accent-emerald-400" checked={rule.enabled} onChange={(e) => { const paymentRules = [...scoring.paymentRules]; paymentRules[i] = { ...rule, enabled: e.target.checked }; setScoring({ ...scoring, paymentRules }); }} />On</label>
          </div>))}
        </div>
        <button onClick={() => void save()} className="btn-primary mt-5">Save & recalculate all records</button>
      </Panel>
    </div>
  );
}
