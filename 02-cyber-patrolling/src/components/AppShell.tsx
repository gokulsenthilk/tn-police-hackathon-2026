"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/", label: "Command Desk", icon: "◈", hint: "Overview" },
  { href: "/intake", label: "NCRP Intake", icon: "▤", hint: "Daily export" },
  { href: "/patrol", label: "Agentic Patrol", icon: "◎", hint: "Live agents" },
  { href: "/queue", label: "Triage Queue", icon: "☰", hint: "Prioritised" },
  { href: "/graph", label: "Infrastructure", icon: "⬡", hint: "Clusters" },
  { href: "/monitoring", label: "Monitoring", icon: "◉", hint: "Re-checks" },
  { href: "/rules", label: "Scoring Rules", icon: "⚖", hint: "Weights" },
  { href: "/audit", label: "Audit Log", icon: "⛓", hint: "Hash-chained" },
];

function Clock() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const f = () => setNow(new Date().toLocaleTimeString("en-IN", { hour12: false, timeZone: "Asia/Kolkata" }));
    f(); const t = setInterval(f, 1000); return () => clearInterval(t);
  }, []);
  return <span className="mono hidden text-xs text-[var(--faint)] md:inline">{now} IST</span>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname(); const router = useRouter(); const [open, setOpen] = useState(false);
  const current = NAV.find((n) => n.href === pathname || (n.href !== "/" && pathname.startsWith(n.href)));
  return (
    <div className="min-h-screen">
      {/* Demo banner — always visible */}
      <div className="no-print sticky top-0 z-50 flex items-center justify-center gap-2.5 border-b border-[rgba(232,179,75,.35)] bg-[linear-gradient(90deg,#2a1c05,#3a2706,#2a1c05)] px-3 py-2 text-center">
        <span className="live-dot shrink-0" />
        <p className="text-[11px] font-bold tracking-[0.18em] text-[var(--brass2)] sm:text-xs">DEMO · SYNTHETIC NCRP DATA · AI OUTPUT IS DECISION SUPPORT ONLY</p>
        <span className="chip mono hidden !border-[rgba(232,179,75,.4)] !text-[var(--brass2)] lg:inline-flex">TN POLICE HACKATHON 2026 · TRACK 2</span>
      </div>

      <div className="mx-auto flex w-full max-w-[1600px]">
        {open && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}
        <aside className={`no-print fixed inset-y-0 left-0 z-40 flex w-[272px] shrink-0 flex-col border-r border-[var(--line)] bg-[#060f1e]/97 backdrop-blur transition-transform lg:sticky lg:top-[37px] lg:h-[calc(100vh-37px)] lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center gap-3 px-5 pb-5 pt-6">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(145deg,#f3c35c,#a8741a)] text-[#221503] shadow-[0_12px_28px_-10px_rgba(232,179,75,.8)]">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M12 2.5 20 5.5v6c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10v-6l8-3Z" fill="currentColor" opacity=".28"/><path d="M12 2.5 20 5.5v6c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10v-6l8-3Z" stroke="currentColor" strokeWidth="1.7"/><path d="m8.8 12 2.2 2.2 4.2-4.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--brass)]">Tamil Nadu Police</p>
              <h1 className="truncate text-[19px] font-extrabold leading-tight tracking-tight">Kaval AI Patrol</h1>
              <p className="text-[11px] text-[var(--muted)]">Cyber Crime Wing · Agentic Intelligence</p>
            </div>
          </div>
          <p className="px-5 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--faint)]">Operations</p>
          <nav className="flex flex-col gap-1 px-3">
            {NAV.map((item) => {
              const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active ? "bg-[linear-gradient(90deg,rgba(232,179,75,.16),rgba(63,210,234,.07))] text-white" : "text-[var(--muted)] hover:bg-[var(--panel)] hover:text-white"}`}>
                  {active && <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-[var(--brass)]" />}
                  <span className={`grid h-8 w-8 place-items-center rounded-lg border text-[15px] ${active ? "border-[rgba(232,179,75,.45)] bg-[#241a06] text-[var(--brass2)]" : "border-[var(--line)] bg-[#0a1a30] text-[var(--cyan)] group-hover:border-[var(--line2)]"}`}>{item.icon}</span>
                  <span className="flex-1 leading-tight"><span className="block font-semibold">{item.label}</span><span className="block text-[11px] font-normal text-[var(--faint)]">{item.hint}</span></span>
                  {active && <span className="text-[var(--brass)]">›</span>}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto space-y-3 p-4">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold"><span className="live-dot" /> Human-in-the-loop</div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">No notice unlocks without a confirmed officer verification. AI never takes enforcement action.</p>
            </div>
            <p className="px-1 text-[10px] leading-relaxed text-[var(--faint)]">Passive inspection only · No payments, credentials or live-site interaction</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="no-print sticky top-[37px] z-20 flex items-center gap-3 border-b border-[var(--line)] bg-[#050c17]/88 px-4 py-3 backdrop-blur-md lg:px-7">
            <span className="lg:hidden"><button className="btn-ghost !px-3 !py-1.5" onClick={() => setOpen((v) => !v)}>☰ Menu</button></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{current?.label ?? "Evidence Record"}</p>
              <p className="hidden truncate text-[11px] text-[var(--faint)] sm:block">Cyber Crime Wing · Command &amp; Intelligence Console</p>
            </div>
            <Clock />
            <span className="chip hidden sm:inline-flex"><span className="live-dot" /> Systems nominal</span>
            <button className="btn-ghost !px-3 !py-1.5 !text-xs" onClick={async () => { await fetch("/api/reset", { method: "POST" }); router.push("/"); router.refresh(); }}>↺ Reset demo</button>
          </header>
          <main className="anim-in mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 lg:px-7 lg:py-8">{children}</main>
          <footer className="no-print border-t border-[var(--line)] px-7 py-4 text-[11px] text-[var(--faint)]">Kaval AI Patrol — demonstration system on synthetic data. Verify every AI finding independently before operational use.</footer>
        </div>
      </div>
    </div>
  );
}

export function Panel({ title, subtitle, children, action, className = "" }: { title?: string; subtitle?: string; children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>{title && <h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em] text-white">{title}</h2>}{subtitle && <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{subtitle}</p>}</div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl"><p className="eyebrow">{eyebrow}</p><h2 className="mt-2 text-[30px] font-extrabold leading-[1.08] tracking-tight sm:text-[34px]">{title}</h2><p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">{description}</p></div>
      {action}
    </div>
  );
}

export const RISK_META: Record<string, { color: string; bg: string; border: string; label: string }> = {
  Critical: { color: "#ff8f9a", bg: "rgba(251,77,94,.16)", border: "rgba(251,77,94,.5)", label: "Critical" },
  High: { color: "#ffb37a", bg: "rgba(251,146,60,.15)", border: "rgba(251,146,60,.5)", label: "High" },
  Medium: { color: "#ffe08a", bg: "rgba(245,197,66,.13)", border: "rgba(245,197,66,.45)", label: "Medium" },
  Low: { color: "#7ce7bd", bg: "rgba(52,211,153,.13)", border: "rgba(52,211,153,.45)", label: "Low" },
};
export function riskColor(level: string) { return RISK_META[level]?.color ?? "#9db1c9"; }

export function RiskBadge({ level }: { level: string }) {
  const m = RISK_META[level] ?? RISK_META.Low;
  return <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide" style={{ color: m.color, background: m.bg, border: `1px solid ${m.border}` }}><span className="h-1.5 w-1.5 rounded-full" style={{ background: m.color }} />{level}</span>;
}
export function StatusBadge({ status }: { status: string }) {
  const hot = status === "Blacklisted" || status === "Previously Actioned";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold ${hot ? "border-[rgba(251,77,94,.45)] bg-[rgba(251,77,94,.12)] text-[#ff9aa4]" : "border-[rgba(63,210,234,.35)] bg-[rgba(63,210,234,.09)] text-[#8fe6f5]"}`}>{status}</span>;
}
export function ScoreMeter({ score, level, showValue = true }: { score: number; level?: string; showValue?: boolean }) {
  const color = level ? riskColor(level) : score >= 75 ? "#fb4d5e" : score >= 50 ? "#fb923c" : score >= 25 ? "#f5c542" : "#34d399";
  return (
    <div className="flex min-w-[92px] items-center gap-2.5">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#132a47]"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(3, Math.min(100, score))}%`, background: `linear-gradient(90deg,${color}88,${color})`, boxShadow: `0 0 12px ${color}66` }} /></div>
      {showValue && <span className="mono text-sm font-extrabold" style={{ color }}>{score}</span>}
    </div>
  );
}
export function ScoreRing({ score, level, size = 92 }: { score: number; level: string; size?: number }) {
  const c = riskColor(level); const r = (size - 10) / 2; const circ = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90"><circle cx={size/2} cy={size/2} r={r} stroke="#173353" strokeWidth="7" fill="none"/><circle cx={size/2} cy={size/2} r={r} stroke={c} strokeWidth="7" fill="none" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ - (circ * Math.min(100, score)) / 100} style={{ filter: `drop-shadow(0 0 6px ${c}88)` }} /></svg>
      <div className="absolute inset-0 grid place-items-center text-center"><div><p className="mono text-[22px] font-extrabold leading-none" style={{ color: c }}>{score}</p><p className="mt-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--faint)]">/ 100 risk</p></div></div>
    </div>
  );
}
export function HashChip({ value, label = "SHA-256" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button title="Copy hash" onClick={() => { void navigator.clipboard?.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1400); }} className="group inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--line2)] bg-[#071426] px-3 py-1.5 text-left transition hover:border-[var(--cyan)]">
      <span className="text-[10px] font-extrabold tracking-widest text-[var(--brass)]">{label}</span>
      <span className="mono truncate text-[11px] text-[var(--muted)] group-hover:text-white">{value.slice(0, 18)}…{value.slice(-8)}</span>
      <span className="text-[11px] text-[var(--cyan)]">{copied ? "Copied ✓" : "⧉"}</span>
    </button>
  );
}
export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return <div className="grid place-items-center rounded-2xl border border-dashed border-[var(--line2)] bg-[#071426]/60 px-6 py-12 text-center"><div><p className="text-3xl text-[var(--faint)]">◎</p><p className="mt-3 font-bold">{title}</p><p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--muted)]">{text}</p>{action && <div className="mt-5">{action}</div>}</div></div>;
}
