"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { EmptyState, PageHeader, Panel, RiskBadge } from "@/components/AppShell";
import { apiFetch } from "@/lib/client-api";

interface Node { id: string; label: string; kind: string; clusterId: string; risk?: string; }
interface Edge { id: string; source: string; target: string; relation: string; }
const KIND: Record<string, { color: string; label: string }> = { domain: { color: "var(--kind-domain)", label: "Domain" }, upi: { color: "var(--kind-upi)", label: "UPI ID" }, ip: { color: "var(--kind-ip)", label: "IP address" }, nameserver: { color: "var(--kind-ns)", label: "Nameserver" }, certificate: { color: "var(--kind-cert)", label: "TLS certificate" }, redirect: { color: "var(--kind-redir)", label: "Redirect target" } };

export default function GraphPage() {
  const [nodes, setNodes] = useState<Node[]>([]); const [edges, setEdges] = useState<Edge[]>([]); const [clusters, setClusters] = useState<Array<{ id: string; label: string; members: string[] }>>([]); const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => { void apiFetch("/api/graph").then((r) => r.json()).then((d) => { setNodes(d.nodes ?? []); setEdges(d.edges ?? []); setClusters(d.clusters ?? []); }); }, []);
  const layout = useMemo(() => {
    const W = 1020; const grouped = new Map<string, Node[]>();
    for (const n of nodes) { const l = grouped.get(n.clusterId) ?? []; l.push(n); grouped.set(n.clusterId, l); }
    const groups = [...grouped.entries()].sort((a, b) => b[1].length - a[1].length);
    const positions = new Map<string, { x: number; y: number }>(); const centers = new Map<string, { x: number; y: number; r: number }>();
    // Even grid fills the canvas. Inside a cluster, infrastructure nodes
    // spiral at the centre and domain nodes sit on an outer ring, so their
    // labels fan outward and never stack on each other.
    const cols = Math.min(3, Math.max(1, groups.length)); const rows = Math.max(1, Math.ceil(groups.length / cols));
    const cellW = W / cols; const cellH = 330; const H = rows * cellH;
    groups.forEach(([cid, members], gi) => {
      const cx = (gi % cols) * cellW + cellW / 2; const cy = Math.floor(gi / cols) * cellH + cellH / 2;
      const r = Math.min(cellW, cellH) / 2 - 16; centers.set(cid, { x: cx, y: cy, r });
      const domains = members.filter((n) => n.kind === "domain"); const rest = members.filter((n) => n.kind !== "domain");
      rest.forEach((n, i) => { const rad = rest.length <= 1 ? 0 : (r * 0.52) * Math.sqrt((i + 0.5) / rest.length); const a = i * 2.39996 - Math.PI / 2; positions.set(n.id, { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad }); });
      domains.forEach((n, i) => { if (domains.length === 1 && rest.length === 0) { positions.set(n.id, { x: cx, y: cy }); return; } const a = (i / Math.max(1, domains.length)) * Math.PI * 2 - Math.PI / 2; const rad = r * 0.84; positions.set(n.id, { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad }); });
    });
    // Label de-collision: start radially outward, clamp inside the canvas,
    // then iteratively push overlapping domain labels apart vertically.
    const labelPos = new Map<string, { x: number; y: number; anchor: string }>();
    const boxes = new Map<string, { l: number; r: number; t: number; b: number }>();
    const domainNodes = nodes.filter((n) => n.kind === "domain");
    for (const n of domainNodes) {
      const p = positions.get(n.id)!; const c = centers.get(n.clusterId); const dx = c ? p.x - c.x : 1; const dy = c ? p.y - c.y : 0; const len = Math.max(1, Math.hypot(dx, dy)); const ux = dx / len; const uy = dy / len;
      const anchor = ux < -0.35 ? "end" : ux > 0.35 ? "start" : "middle";
      let lx = p.x + ux * 20; const ly = p.y + uy * 20 + 4; const w = Math.min(n.label.length, 30) * 6.4 + 6;
      if (anchor === "end") lx = Math.max(lx, 8 + w); if (anchor === "start") lx = Math.min(lx, W - 8 - w); if (anchor === "middle") lx = Math.min(Math.max(lx, 8 + w / 2), W - 8 - w / 2);
      labelPos.set(n.id, { x: lx, y: ly, anchor });
      boxes.set(n.id, { l: anchor === "end" ? lx - w : anchor === "start" ? lx : lx - w / 2, r: anchor === "end" ? lx : anchor === "start" ? lx + w : lx + w / 2, t: ly - 10, b: ly + 3 });
    }
    for (let iter = 0; iter < 40; iter++) {
      let moved = false;
      for (let i = 0; i < domainNodes.length; i++) for (let j = i + 1; j < domainNodes.length; j++) {
        const a = boxes.get(domainNodes[i].id)!; const b = boxes.get(domainNodes[j].id)!;
        const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l); const oy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
        if (ox > -4 && oy > 0) { const push = oy / 2 + 3; const la = labelPos.get(domainNodes[i].id)!; const lb = labelPos.get(domainNodes[j].id)!; const dir = la.y <= lb.y ? -1 : 1; la.y += dir * push; lb.y -= dir * push; a.t += dir * push; a.b += dir * push; b.t -= dir * push; b.b -= dir * push; moved = true; }
      }
      if (!moved) break;
    }
    for (const n of domainNodes) { const lp = labelPos.get(n.id)!; lp.y = Math.min(Math.max(lp.y, 14), H - 6); }
    return { width: W, height: H, positions, centers, labelPos };
  }, [nodes]);
  const sel = nodes.find((n) => n.id === selected);
  const selEdges = sel ? [...new Map(edges.filter((e) => e.source === sel.id || e.target === sel.id).map((e) => [`${e.relation}:${e.source === sel.id ? e.target : e.source}`, e])).values()] : [];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Intelligence · Infrastructure" title="Infrastructure cluster graph" description="One fraud ring rarely uses one domain. Domains are grouped by shared IP, nameserver, TLS certificate, redirect target or UPI ID — click any node to inspect its links." />
      {nodes.length === 0 ? <EmptyState title="No infrastructure mapped yet" text="Run the agentic patrol and shared-infrastructure clusters will appear here." action={<Link href="/patrol" className="btn-primary !py-2">Run patrol</Link>} /> : (
        <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
          <Panel>
            <div className="mb-3 flex flex-wrap gap-2">{Object.entries(KIND).map(([k, v]) => <span key={k} className="chip"><span className="h-2 w-2 rounded-full" style={{ background: v.color }} />{v.label}</span>)}</div>
            <div className="graph-scroll rounded-xl bg-[var(--graph-bg)]">
            <svg viewBox={`0 0 ${layout.width} ${layout.height}`} className="max-h-[640px] w-full rounded-xl bg-[var(--graph-bg)]">
              {[...layout.centers.entries()].map(([cid, c]) => <circle key={cid} cx={c.x} cy={c.y} r={c.r} fill="color-mix(in srgb, var(--cyan) 6%, transparent)" stroke="color-mix(in srgb, var(--cyan) 22%, transparent)" strokeDasharray="4 6" />)}
              {edges.map((e) => { const f = layout.positions.get(e.source); const t = layout.positions.get(e.target); if (!f || !t) return null; const hot = sel && (e.source === sel.id || e.target === sel.id);
                return <line key={e.id} x1={f.x} y1={f.y} x2={t.x} y2={t.y} stroke={hot ? "var(--accent)" : "var(--line2)"} strokeWidth={hot ? 2.2 : 1.1} />; })}
              {nodes.map((n) => { const p = layout.positions.get(n.id); if (!p) return null; const meta = KIND[n.kind] ?? KIND.nameserver; const isSel = selected === n.id;
                return (<g key={n.id} onClick={() => setSelected(isSel ? null : n.id)} className="cursor-pointer">
                  <circle cx={p.x} cy={p.y} r={22} fill="transparent" />
                  {isSel && <circle cx={p.x} cy={p.y} r={20} fill="none" stroke={meta.color} strokeWidth="1" opacity=".6" />}
                  <circle cx={p.x} cy={p.y} r={n.kind === "domain" ? 11 : 8} fill={meta.color} stroke="var(--graph-bg)" strokeWidth="2.5" />
                </g>); })}
              {nodes.filter((n) => n.kind === "domain" || selected === n.id).map((n) => { const p = layout.positions.get(n.id); if (!p) return null; const isSel = selected === n.id; const lp = layout.labelPos.get(n.id); const short = n.label.length > 30 ? `${n.label.slice(0, 28)}…` : n.label; const lx = lp?.x ?? p.x + 14; const ly = lp?.y ?? p.y + 4; const anchor = (lp?.anchor ?? "start") as "start" | "end" | "middle"; return <text key={`label-${n.id}`} x={lx} y={ly} textAnchor={anchor} fill={isSel ? "var(--text)" : "var(--graph-label)"} fontSize="10.5" fontWeight={isSel ? 700 : 600} style={{ paintOrder: "stroke", stroke: "var(--graph-halo)", strokeWidth: 4.5, pointerEvents: "none" }}>{short}</text>; })}
            </svg>
            </div>
            <p className="mt-2 text-xs text-[var(--muted)] lg:hidden">Swipe sideways to pan the graph. Tap a node to inspect its links.</p>
            <p className="mt-3 text-xs text-[var(--faint)]">{nodes.length} nodes · {edges.length} shared-infrastructure links · {clusters.length} clusters. Dashed rings mark cluster boundaries.</p>
          </Panel>
          <div className="space-y-4">
            <Panel title="Selected node">
              {sel ? <div><div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: (KIND[sel.kind] ?? KIND.ip).color }} /><p className="break-all font-extrabold">{sel.label}</p></div>
                <p className="mt-1.5 text-xs text-[var(--muted)]">{(KIND[sel.kind] ?? KIND.ip).label} · Cluster {sel.clusterId}</p>
                {sel.risk && <div className="mt-2.5"><RiskBadge level={sel.risk} /></div>}
                {selEdges.length > 0 ? <ul className="mt-3.5 space-y-1.5">{selEdges.map((e) => { const other = nodes.find((n) => n.id === (e.source === sel.id ? e.target : e.source)); return <li key={e.id} className="rounded-lg bg-[var(--surface-inset)] px-2.5 py-2 text-[11px] leading-relaxed"><span className="text-[var(--brass2)]">{e.relation}</span><br /><span className="break-anywhere text-[var(--muted)]">{other?.label ?? "—"}</span></li>; })}</ul> : <p className="mt-3 text-xs text-[var(--muted)]">No shared links recorded.</p>}
              </div> : <p className="text-sm leading-relaxed text-[var(--muted)]">Click any node — domains are gold, UPI IDs red, IPs cyan — to see what it shares infrastructure with.</p>}
            </Panel>
            <Panel title={`Clusters · ${clusters.length}`}>
              <ul className="space-y-3">{clusters.map((c) => <li key={c.id} className="rounded-xl border border-[var(--line)] bg-[var(--surface-inset)] p-3"><p className="break-anywhere text-[13px] font-bold leading-snug">{c.label}</p><p className="mt-1.5 break-anywhere text-[11px] leading-relaxed text-[var(--muted)]">{c.members.join(" · ")}</p></li>)}</ul>
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}
