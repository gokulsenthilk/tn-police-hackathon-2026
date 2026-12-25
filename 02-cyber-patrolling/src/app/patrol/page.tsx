"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { EmptyState, PageHeader, Panel } from "@/components/AppShell";
import { Button } from "@/components/ui";
import { apiFetch } from "@/lib/client-api";

interface PatrolEvent { id: string; at: string; agent: string; level: string; message: string; }

const AGENTS = [
  { name: "Orchestrator", icon: "⬢", desc: "Delegates & sequences the patrol", color: "var(--accent)" },
  { name: "Extraction Agent", icon: "⌖", desc: "URLs, UPI, handles with source spans", color: "var(--cyan)" },
  { name: "Correlation Agent", icon: "⛓", desc: "Intel DB & look-alike matching", color: "var(--high)" },
  { name: "Inspection Agent", icon: "◉", desc: "Passive sandbox capture + hash", color: "var(--ok)" },
  { name: "Enrichment Agent", icon: "🌐", desc: "Registrar, IP / ASN, TLS, age", color: "var(--info)" },
  { name: "Payment Intelligence Agent", icon: "₹", desc: "UPI, QR decode, 16 red flags", color: "var(--high)" },
  { name: "Scoring & Classification Agent", icon: "⚖", desc: "Weighted score & fraud category", color: "var(--crit)" },
];
function agentMeta(name: string) { return AGENTS.find((a) => name.toLowerCase().includes(a.name.split(" ")[0].toLowerCase())) ?? AGENTS[0]; }

export default function PatrolPage() {
  const [events, setEvents] = useState<PatrolEvent[]>([]);
  const [running, setRunning] = useState(false); const [error, setError] = useState(""); const [done, setDone] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  useEffect(() => { void apiFetch("/api/patrol").then((r) => r.json()).then((d) => { setEvents(d.events ?? []); setDone(Boolean(d.completedAt)); }); }, []);
  useEffect(() => { feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" }); }, [events.length]);

  const activeAgents = useMemo(() => new Set(events.map((e) => agentMeta(e.agent).name)), [events]);
  const lastAgent = events.length ? agentMeta(events[events.length - 1].agent).name : null;
  const progress = done ? 100 : Math.min(96, Math.round((activeAgents.size / AGENTS.length) * 100));

  async function run() {
    setRunning(true); setError(""); setDone(false); setEvents([]);
    const res = await apiFetch("/api/patrol", { method: "POST" });
    if (!res.body) { setError("No activity stream returned."); setRunning(false); return; }
    const reader = res.body.getReader(); const decoder = new TextDecoder(); let buffer = "";
    while (true) {
      const { value, done: sd } = await reader.read(); if (sd) break;
      buffer += decoder.decode(value, { stream: true });
      const chunks = buffer.split("\n\n"); buffer = chunks.pop() ?? "";
      for (const chunk of chunks) {
        const line = chunk.replace(/^data: /, ""); if (!line) continue;
        const p = JSON.parse(line) as { type: string; event?: PatrolEvent; error?: string };
        if (p.type === "event" && p.event) setEvents((c) => [...c, p.event!]);
        if (p.type === "error") setError(p.error ?? "Patrol failed");
        if (p.type === "done") setDone(true);
      }
    }
    setRunning(false);
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Step 02 · Live agentic patrol" title="Live agentic patrol pipeline" description="The Orchestrator delegates to six specialist agents. Inspection is a passive sandbox simulation — deterministic SHA-256 evidence, no live-site interaction."
        action={<Button variant="primary" size="lg" className="w-full sm:w-auto" disabled={running} loading={running} onClick={() => void run()}>{running ? "Patrol running…" : "▶ Run Agentic Patrol"}</Button>} />

      {/* Agent flow */}
      <Panel title="Orchestrator → specialist agents" subtitle={running ? "Live — agents are working the batch now." : done ? "Patrol complete. Every agent has reported." : "Idle — run the patrol to watch delegation in real time."}
        action={<span className="chip"><span className={running ? "live-dot" : "h-2 w-2 rounded-full bg-[var(--faint)]"} /> {running ? "STREAMING" : done ? "COMPLETE" : "IDLE"}</span>}>
        <div className="relative mb-5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-hover)]"><div className="h-full rounded-full bg-[linear-gradient(90deg,#e8b34b,#3fd2ea)] transition-all duration-500" style={{ width: `${running || done ? progress : 0}%` }} />{running && <div className="absolute inset-y-0 w-1/3 bg-white/25 blur-sm" style={{ animation: "scan 1.4s linear infinite" }} />}</div>
        <div className="grid gap-2.5 min-[420px]:grid-cols-2 xl:grid-cols-4">
          {AGENTS.map((a, i) => {
            const active = activeAgents.has(a.name); const isCurrent = running && lastAgent === a.name;
            return (
              <div key={a.name} className={`relative min-w-0 rounded-xl border p-4 transition-all duration-300 ${isCurrent ? "gate-unlock" : ""}`} style={{ borderColor: active ? `color-mix(in srgb, ${a.color} 45%, var(--line))` : "var(--line)", background: active ? `color-mix(in srgb, ${a.color} 10%, var(--panel))` : "var(--surface-inset)", boxShadow: isCurrent ? `0 0 0 1px color-mix(in srgb, ${a.color} 40%, transparent)` : undefined }}>
                <div className="flex items-center justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl text-lg font-extrabold" style={{ background: `color-mix(in srgb, ${a.color} 14%, transparent)`, color: a.color, border: `1px solid color-mix(in srgb, ${a.color} 35%, transparent)` }}>{a.icon}</span>
                  <span className={`text-[10px] font-extrabold uppercase tracking-widest ${isCurrent ? "" : active ? "text-[var(--ok)]" : "text-[var(--faint)]"}`} style={isCurrent ? { color: a.color } : undefined}>{isCurrent ? "● Working" : active ? "✓ Done" : "Queued"}</span></div>
                <p className="mt-3 text-[13px] font-extrabold leading-snug">{a.name}</p><p className="mt-1 text-[11px] leading-relaxed text-[var(--muted)]">{a.desc}</p>
                {i < AGENTS.length - 1 && <span className="absolute -right-2 top-1/2 z-10 hidden -translate-y-1/2 text-[var(--faint)] xl:block">›</span>}
              </div>
            );
          })}
          <div className="grid place-items-center rounded-xl border border-dashed border-[var(--line2)] p-4 text-center"><div><p className="mono text-2xl font-extrabold text-[var(--brass2)]">{events.length}</p><p className="text-[11px] font-bold uppercase tracking-wider text-[var(--faint)]">Events streamed</p></div></div>
        </div>
      </Panel>

      {error && <p className="rounded-xl border border-[rgba(251,77,94,.45)] bg-[rgba(251,77,94,.1)] px-4 py-3 text-sm text-[var(--crit)]">{error}</p>}

      <Panel title="Agent activity feed" subtitle="Streaming directly from the orchestrator. Warnings are surfaced, never hidden." action={done ? <Link href="/queue" className="btn-primary !py-2">Open triage queue →</Link> : undefined}>
        <div ref={feedRef} className="max-h-[58vh] space-y-2 overflow-y-auto pr-1">
          {events.length === 0 ? <EmptyState title="No patrol events yet" text="Load a batch in NCRP Intake, then run the patrol. Each agent's findings will stream here live." action={<Link href="/intake" className="btn-ghost">Go to intake</Link>} /> :
            events.map((e) => { const m = agentMeta(e.agent); return (
              <div key={e.id} className="feed-in flex gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-inset)] py-2.5 pl-3 pr-3.5" style={{ borderLeft: `3px solid ${e.level === "warn" ? "#f5c542" : e.level === "error" ? "#fb4d5e" : m.color}` }}>
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[13px]" style={{ background: `color-mix(in srgb, ${m.color} 14%, transparent)`, color: m.color }}>{m.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: m.color }}>{e.agent}</span><span className="mono text-[10px] text-[var(--faint)]">{new Date(e.at).toLocaleTimeString("en-IN")}</span></div>
                  <p className={`mt-0.5 break-anywhere text-[13px] leading-relaxed ${e.level === "warn" ? "text-[var(--med)]" : e.level === "error" ? "text-[var(--crit)]" : "text-[var(--text)]"}`}>{e.message}</p>
                </div>
              </div> ); })}
        </div>
      </Panel>
      {done && <div className="card flex flex-col items-stretch justify-between gap-3 border !border-[rgba(52,211,153,.4)] p-4 sm:flex-row sm:items-center sm:p-5"><div className="min-w-0"><p className="font-extrabold text-[var(--ok)]">✓ Patrol complete</p><p className="mt-0.5 text-sm leading-relaxed text-[var(--muted)]">Records are scored and sorted. AI labels stay recommendations until an officer verifies them.</p></div><Link href="/queue" className="btn-primary w-full justify-center sm:w-auto">Open prioritised triage queue →</Link></div>}
    </div>
  );
}
