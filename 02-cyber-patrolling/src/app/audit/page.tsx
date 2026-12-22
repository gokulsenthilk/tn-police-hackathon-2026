"use client";
import { useEffect, useMemo, useState } from "react";
import { EmptyState, HashChip, PageHeader, Panel } from "@/components/AppShell";
import { SearchInput } from "@/components/ui";
import { apiFetch } from "@/lib/client-api";
type Entry = { id: string; at: string; actor: string; action: string; entity: string; detail: string; hash: string };
const ACTOR_COLOR: Record<string, string> = { Orchestrator: "var(--accent)", orchestrator: "var(--accent)", Officer: "var(--ok)", officer: "var(--ok)", System: "var(--cyan)", system: "var(--cyan)" };
function actorColor(actor: string) { return ACTOR_COLOR[actor] ?? "var(--cyan)"; }
export default function AuditPage() {
  const [entries, setEntries] = useState<Entry[]>([]); const [q, setQ] = useState("");
  useEffect(() => { void apiFetch("/api/audit").then((r) => r.json()).then((d) => setEntries(d.entries ?? [])); }, []);
  const filtered = useMemo(() => entries.filter((e) => !q || `${e.actor} ${e.action} ${e.entity} ${e.detail}`.toLowerCase().includes(q.toLowerCase())), [entries, q]);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Accountability · Append-only" title="Immutable audit log" description="Every intake, agent step, officer verification and notice draft — hash-chained so any tampering breaks the chain. Nothing here can be edited or deleted." />
      <Panel action={<SearchInput value={q} onChange={setQ} placeholder="Filter actor, action, detail…" className="!w-64" />}>
        {entries.length === 0 ? <EmptyState title="Audit chain is empty" text="Load a batch or run the patrol — the first entry starts the chain." /> : filtered.length === 0 ? <EmptyState title="No matching entries" text="Clear the filter to see the full chain." /> : (
          <ol className="relative ml-2 space-y-3 border-l border-[var(--line2)] pl-6">
            {filtered.map((e, i) => (
              <li key={e.id} className="feed-in relative rounded-xl border border-[var(--line)] bg-[var(--surface-inset)] p-4">
                <span className="absolute -left-[31px] top-5 h-2.5 w-2.5 rounded-full border-2 border-[var(--bg)]" style={{ background: actorColor(e.actor) }} />
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold" style={{ color: actorColor(e.actor), background: "var(--surface-hover)", border: "1px solid var(--line2)" }}>{e.actor}</span>
                  <span className="text-sm font-extrabold">{e.action}</span><span className="mono text-xs text-[var(--muted)]">{e.entity}</span>
                  <span className="mono ml-auto text-[11px] text-[var(--faint)]">#{entries.length - i} · {new Date(e.at).toLocaleString("en-IN")}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{e.detail}</p>
                <div className="mt-3"><HashChip value={e.hash} label="ENTRY HASH" /></div>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-4 text-xs text-[var(--faint)]">Each entry&apos;s hash covers the previous entry&apos;s hash — altering history invalidates every link after it.</p>
      </Panel>
    </div>
  );
}
