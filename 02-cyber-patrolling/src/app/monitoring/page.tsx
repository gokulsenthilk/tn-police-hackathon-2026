"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { EmptyState, PageHeader, Panel } from "@/components/AppShell";
import { Button } from "@/components/ui";
import { apiFetch } from "@/lib/client-api";
interface AlertItem { id: string; change: string; severity: string; }
interface Target { domain: string; status: string; ip: string; upiIds: string[]; checks: number; alerts: AlertItem[]; }

export default function MonitoringPage() {
  const [targets, setTargets] = useState<Target[]>([]); const [busy, setBusy] = useState<string | null>(null);
  async function load() { const res = await apiFetch("/api/monitoring"); const d = (await res.json()) as { targets?: Target[] }; setTargets(d.targets ?? []); }
  useEffect(() => { let c = false; void apiFetch("/api/monitoring").then((r) => r.json()).then((d: { targets?: Target[] }) => { if (!c) setTargets(d.targets ?? []); }); return () => { c = true; }; }, []);
  async function recheck(domain: string) { setBusy(domain); await apiFetch("/api/monitoring", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain }) }); await load(); setBusy(null); }
  const alertTotal = targets.reduce((n, t) => n + t.alerts.length, 0);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Watchlist · Periodic re-checks" title="Monitoring & change alerts" description="Tracked domains are re-checked for availability, UPI rotation and redirect changes. Demo alerts are deterministic — every alert lands in the audit log." />
      <div className="grid grid-cols-3 gap-2 sm:gap-3">{[["Domains watched", targets.length, "var(--cyan)"], ["Total re-checks", targets.reduce((n, t) => n + t.checks, 0), "var(--accent)"], ["Change alerts", alertTotal, "var(--crit)"]].map(([l, v, c]) => <div key={String(l)} className="card min-w-0 p-3 sm:p-4"><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--faint)] sm:text-[11px] sm:tracking-[0.14em]">{l}</p><p className="mono mt-1.5 text-2xl font-extrabold sm:text-3xl" style={{ color: String(c) }}>{v}</p></div>)}</div>
      <Panel>
        {targets.length === 0 ? <EmptyState title="No watchlist yet" text="Run the agentic patrol first — scored domains are placed under monitoring automatically." action={<Link href="/patrol" className="btn-primary !py-2">Run patrol</Link>} /> : (
          <div className="space-y-3">{targets.map((t) => (
            <div key={t.domain} className={`rounded-xl border p-4 transition ${t.alerts.length ? "border-[rgba(251,146,60,.4)] bg-[rgba(251,146,60,.04)]" : "border-[var(--line)] bg-[var(--surface-inset)]"}`}>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <span className={`live-dot ${t.alerts.length ? "!bg-[#fb923c]" : ""}`} />
                <div className="min-w-0 flex-1"><p className="break-anywhere font-extrabold">{t.domain}</p><p className="mono mt-0.5 break-anywhere text-[11px] text-[var(--muted)]">{t.status} · IP {t.ip} · UPI {t.upiIds.join(", ") || "none"} · {t.checks} check{t.checks === 1 ? "" : "s"}</p></div>
                <Button variant="outline" size="sm" className="w-full sm:w-auto" disabled={busy === t.domain} loading={busy === t.domain} onClick={() => void recheck(t.domain)}>{busy === t.domain ? "Checking…" : "↻ Re-check now"}</Button>
              </div>
              {t.alerts.length > 0 && <ul className="mt-3 space-y-1.5">{t.alerts.map((a) => <li key={a.id} className={`flex gap-2.5 rounded-xl px-3.5 py-2.5 text-sm ${a.severity === "critical" ? "border border-[rgba(251,77,94,.4)] bg-[rgba(251,77,94,.08)] text-[var(--crit)]" : "border border-[rgba(245,197,66,.35)] bg-[rgba(245,197,66,.06)] text-[var(--med)]"}`}><span className="shrink-0">{a.severity === "critical" ? "⛔" : "⚠"}</span><span className="min-w-0 break-anywhere">{a.change}</span></li>)}</ul>}
            </div>))}
          </div>
        )}
      </Panel>
    </div>
  );
}
