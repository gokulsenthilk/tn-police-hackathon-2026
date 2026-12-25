"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { HashChip, Panel, RiskBadge, ScoreRing, StatusBadge } from "@/components/AppShell";
import { Button, Checkbox, SearchableSelect, Textarea } from "@/components/ui";
import { apiFetch, detailHref } from "@/lib/client-api";
import type { Complaint, NoticeDraft, TriageRecord } from "@/lib/types";

const CATEGORIES = ["Phishing website","Fake website","Impersonation website","Fake government website","Fake banking/financial website","Fake investment/trading website","Fake loan website","Fake job/recruitment website","Fake e-commerce/shopping website","Fake customer-care/support website","Fake service-provider website","Fake social-media/login page","Malware/malicious download website","Scam/fraud landing page","Gambling/betting-related website","Illegal content website","Fraudulent payment website","Cryptocurrency/virtual-asset scam website","Other cyber-fraud website","Suspicious website – category undetermined","Benign/legitimate website","Requires Further Examination"];
interface DetailPayload { error?: string; record?: TriageRecord; complaint?: Complaint | null; notice?: NoticeDraft | null; }

function Highlighted({ text, needles }: { text: string; needles: string[] }) {
  const parts = useMemo(() => {
    const uniq = [...new Set(needles.filter((n) => n && n.length > 3))].sort((a, b) => b.length - a.length);
    if (!uniq.length) return [{ t: text, hit: false }];
    const lower = text.toLowerCase(); const out: Array<{ t: string; hit: boolean }> = []; let i = 0;
    while (i < text.length) {
      let found: string | null = null;
      for (const n of uniq) { if (lower.startsWith(n.toLowerCase(), i)) { found = n; break; } }
      if (found) { out.push({ t: text.slice(i, i + found.length), hit: true }); i += found.length; }
      else { const last = out[out.length - 1]; if (last && !last.hit) last.t += text[i]; else out.push({ t: text[i], hit: false }); i++; }
    }
    return out;
  }, [text, needles]);
  return <p className="text-[15px] leading-[1.85]">{parts.map((p, i) => p.hit ? <mark key={i} className="rounded-md bg-[rgba(232,179,75,.28)] px-1 py-0.5 font-semibold text-[var(--brass)] ring-1 ring-[rgba(232,179,75,.45)]">{p.t}</mark> : <span key={i}>{p.t}</span>)}</p>;
}

export default function RecordDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const [data, setData] = useState<DetailPayload | null>(null);
  const [decision, setDecision] = useState("accept"); const [category, setCategory] = useState(""); const [remarks, setRemarks] = useState(""); const [flags, setFlags] = useState<string[]>([]); const [message, setMessage] = useState("");
  async function load() {
    const res = await apiFetch(`/api/queue/${encodeURIComponent(id)}`);
    const json = (await res.json()) as DetailPayload;
    setData(json);
    if (json.record) {
      setFlags(json.record.review.confirmedFlagIds ?? []);
      setRemarks(json.record.review.remarks ?? "");
      setCategory(json.record.review.officerCategory ?? json.record.risk.fraudType);
    }
  }
  useEffect(() => {
    if (!id) { setData({ error: "Missing record ID." }); return; }
    let c = false;
    void apiFetch(`/api/queue/${encodeURIComponent(id)}`).then((r) => r.json()).then((json: DetailPayload) => {
      if (c) return;
      setData(json);
      if (json.record) {
        setFlags(json.record.review.confirmedFlagIds ?? []);
        setRemarks(json.record.review.remarks ?? "");
        setCategory(json.record.review.officerCategory ?? json.record.risk.fraudType);
      }
    });
    return () => { c = true; };
  }, [id]);

  if (!data) return <div className="card p-10 text-center text-sm text-[var(--muted)]"><span className="blink text-[var(--cyan)]">●</span> Loading evidence record…</div>;
  if (data.error || !data.record) return <div className="card p-8 text-center"><p className="font-bold text-[var(--crit)]">{data.error ?? "Record not found."}</p><Link href="/queue" className="btn-ghost mt-4">← Back to queue</Link></div>;
  const record = data.record; const locked = record.review.verification !== "Confirmed";
  const triggeredPay = record.payment.flags.filter((f) => f.triggered);

  async function verify(confirm: boolean) {
    const res = await apiFetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recordId: record.id, decision, category, confirmedFlagIds: flags, remarks, confirm }) });
    const json = (await res.json()) as { record: TriageRecord };
    setMessage(confirm ? `Verification ${json.record.review.verification} — gate updated.` : "Review saved; confirmation still pending."); await load();
  }
  async function draftNotice() {
    const res = await apiFetch("/api/notice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recordId: record.id }) });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) setMessage(json.error ?? "Notice locked");
    else router.push(detailHref("notices", record.id));
  }

  return (
    <div className="space-y-5">
      <section className="card relative overflow-hidden p-4 sm:p-6">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[rgba(251,77,94,.09)] blur-3xl" />
        <div className="relative flex flex-col items-stretch gap-5 sm:flex-row sm:flex-wrap sm:items-center">
          <ScoreRing score={record.risk.riskScore} level={record.risk.riskLevel} size={104} />
          <div className="min-w-0 flex-1">
            <Link href="/queue" className="text-xs font-bold text-[var(--cyan)] hover:underline">← Triage queue</Link>
            <h2 className="mt-1.5 break-anywhere text-[22px] font-extrabold leading-tight tracking-tight sm:text-[30px]">{record.domain}</h2>
            <p className="mono mt-1 break-anywhere text-xs text-[var(--muted)]">{record.url}</p>
            <div className="mt-3 flex flex-wrap gap-2"><RiskBadge level={record.risk.riskLevel} /><StatusBadge status={record.primaryStatus} /><span className="chip max-w-full">{record.risk.fraudType}</span><span className="chip">AI confidence {record.risk.aiConfidence}%</span><span className="chip mono max-w-full break-anywhere">{record.complaintId}</span></div>
          </div>
          <div className={`w-full rounded-xl border p-4 text-center sm:w-auto sm:shrink-0 ${locked ? "border-[rgba(245,197,66,.45)] bg-[rgba(245,197,66,.07)]" : "border-[rgba(52,211,153,.5)] bg-[rgba(52,211,153,.09)]"}`}>
            <p className="text-2xl">{locked ? "🔒" : "🔓"}</p>
            <p className={`mt-1 text-xs font-extrabold uppercase tracking-wider ${locked ? "text-[var(--med)]" : "text-[var(--ok)]"}`}>{locked ? "Notice locked" : "Notice unlocked"}</p>
            <p className="mt-0.5 text-[11px] text-[var(--muted)]">Verification: {record.review.verification}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Complaint source spans" subtitle="Highlighted indicators are quoted exactly as extracted — verify them against the narrative.">
          {data.complaint ? <Highlighted text={data.complaint.crimeAdditionalInfo} needles={record.indicators.map((i) => i.value)} /> : <p className="text-sm text-[var(--muted)]">Complaint narrative unavailable.</p>}
          <div className="mt-4 space-y-2">
            {record.indicators.map((ind) => (
              <div key={ind.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-inset)] px-3 py-2.5 text-sm">
                <span className="chip !border-[rgba(63,210,234,.4)] !text-[var(--cyan)]">{ind.type}</span><span className="mono min-w-0 break-anywhere text-[13px] font-bold">{ind.value}</span>
                <span className="mono w-full text-[10px] text-[var(--faint)] sm:ml-auto sm:w-auto">{ind.field} [{ind.spanStart}:{ind.spanEnd}]</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Passive inspection evidence" subtitle="Sandboxed capture simulation. The hash is the evidence anchor." action={<HashChip value={record.inspection.evidenceHash} />}>
          <div className="flex flex-wrap gap-2">
            <span className="chip">HTTP <b className="text-[var(--text)]">{record.inspection.httpStatus ?? "n/a"}</b></span><span className="chip">Captured {new Date(record.inspection.capturedAt).toLocaleString("en-IN")}</span>{record.inspection.failure && <span className="chip !border-[rgba(245,197,66,.45)] !text-[var(--med)]">⚠ {record.inspection.failure}</span>}
          </div>
          {record.inspection.failure && <p className="mt-3 rounded-xl border border-[rgba(245,197,66,.35)] bg-[rgba(245,197,66,.07)] px-3.5 py-2.5 text-sm text-[var(--med)]">{record.inspection.failure} — {record.inspection.failureDetail} The failed capture is itself recorded as evidence.</p>}
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--faint)]">Redirect chain</p>
          <ol className="mt-2.5">
            {record.inspection.redirectChain.map((hop, i) => (
              <li key={`${hop.url}-${i}`} className="relative flex gap-3 pb-4 pl-1 last:pb-0">
                {i < record.inspection.redirectChain.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-28px)] w-px bg-[var(--line2)]" />}
                <span className={`mono z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border text-[11px] font-extrabold ${hop.status >= 400 ? "border-[rgba(251,77,94,.5)] bg-[var(--crit-soft)] text-[var(--crit)]" : hop.status >= 300 ? "border-[rgba(245,197,66,.5)] bg-[var(--warn-soft)] text-[var(--med)]" : "border-[rgba(52,211,153,.5)] bg-[var(--ok-soft)] text-[var(--ok)]"}`}>{hop.status}</span>
                <div className="min-w-0 pt-1"><p className="mono break-all text-xs leading-relaxed">{hop.url}</p><p className="text-[11px] text-[var(--faint)]">{i === 0 ? "Original URL" : i === record.inspection.redirectChain.length - 1 ? "Final landing" : `Redirect hop ${i}`}</p></div>
              </li>
            ))}
          </ol>
          {record.inspection.snapshot ? (
            <div className="mt-4 overflow-hidden rounded-xl border border-[var(--line2)] shadow-[0_20px_40px_-20px_rgba(0,0,0,.8)]">
              <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5 text-[var(--text)]" style={{ background: record.inspection.snapshot.accent }}><span className="flex gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-white/50" /><i className="h-2.5 w-2.5 rounded-full bg-white/50" /><i className="h-2.5 w-2.5 rounded-full bg-white/50" /></span><span className="mono min-w-0 flex-1 truncate text-[11px]">Simulated snapshot · {record.inspection.snapshot.title}</span><span className="shrink-0 rounded bg-black/25 px-1.5 py-0.5 text-[9px] font-extrabold tracking-widest">EVIDENCE</span></div>
              <div className="bg-[#f5f1e8] p-4 text-[#1b1b1b] sm:p-5"><p className="text-lg font-extrabold leading-snug sm:text-xl">{record.inspection.snapshot.headline}</p><ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{record.inspection.snapshot.claims.map((c) => <li key={c}>{c}</li>)}</ul><div className="mt-4 flex flex-wrap gap-1.5">{record.inspection.snapshot.elements.map((e) => <span key={e} className="rounded-full bg-[#e7dfcd] px-2 py-0.5 text-[11px] font-semibold">{e}</span>)}</div></div>
            </div>
          ) : <p className="mt-4 rounded-xl border border-dashed border-[var(--line2)] p-4 text-sm text-[var(--muted)]">No page snapshot — failed capture recorded above.</p>}
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Domain intelligence" subtitle="Registration, hosting and blacklist posture at capture time.">
          <dl className="grid gap-2.5 sm:grid-cols-2">
            {[["Registrar", record.enrichment.registrar], ["Created → Expiry", `${record.enrichment.createdOn} → ${record.enrichment.expiresOn}`], ["Domain age", `${record.enrichment.domainAgeDays} days · ${record.enrichment.status}`], ["IP / ASN", `${record.enrichment.ip} / ${record.enrichment.asn}`], ["Hosting", record.enrichment.hosting], ["TLS issuer", `${record.enrichment.tlsIssuer}`], ["TLS validity", `${record.enrichment.tlsValidFrom} → ${record.enrichment.tlsValidTo}`], ["Blacklist verdict", record.enrichment.blacklistVerdict]].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-[var(--line)] bg-[var(--surface-inset)] px-3.5 py-3"><dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--faint)]">{k}</dt><dd className="mt-1 break-words text-sm font-semibold">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-3 break-anywhere text-xs text-[var(--muted)]">Nameservers: <span className="mono">{record.enrichment.nameservers.join(", ") || "n/a"}</span></p>
          <div className="mt-4 space-y-1.5">{record.correlations.filter((h) => h.value.includes(record.domain) || h.relatedTo).slice(0, 8).map((h, i) => <p key={i} className="flex flex-wrap items-start gap-2 rounded-lg bg-[var(--surface-inset)] px-3 py-2 text-xs leading-relaxed"><StatusBadge status={h.status} /> <span className="min-w-0 break-anywhere">{h.matchBasis}</span></p>)}</div>
        </Panel>

        <Panel title={`Payment intelligence · ${triggeredPay.length}/16 red flags`} subtitle={`Modes: ${record.payment.modes.join(", ") || "None"} · Gateway: ${record.payment.gateway}`} action={<span className={`mono rounded-full border px-3 py-1 text-sm font-extrabold ${record.payment.paymentRiskPct >= 60 ? "border-[rgba(251,77,94,.5)] bg-[rgba(251,77,94,.12)] text-[var(--crit)]" : "border-[var(--line2)] text-[var(--brass2)]"}`}>Payment Risk {record.payment.paymentRiskPct}%</span>}>
          <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-hover)]"><div className="h-full rounded-full bg-[linear-gradient(90deg,#f5c542,#fb4d5e)]" style={{ width: `${record.payment.paymentRiskPct}%` }} /></div>
          {record.payment.upiIds.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{record.payment.upiIds.map((u) => <span key={u} className="chip mono max-w-full break-anywhere !text-[var(--high)]">₹ {u}</span>)}</div>}
          {record.payment.qrPayload && <p className="mono mt-3 break-all rounded-xl bg-[var(--surface-inset)] px-3 py-2.5 text-[11px] leading-relaxed text-[var(--muted)]"><b className="text-[var(--brass)]">QR DECODED&nbsp;</b>{record.payment.qrPayload}</p>}
          <ul className="mt-4 grid gap-2">
            {record.payment.flags.map((f, i) => (
              <li key={f.id} className={`flex flex-wrap gap-3 rounded-xl border px-3.5 py-2.5 text-sm ${f.triggered ? "border-[rgba(251,146,60,.4)] bg-[rgba(251,146,60,.07)]" : "border-[rgba(30,58,92,.75)] bg-[var(--surface-inset)]/50 opacity-80"}`}>
                <span className={`mono text-xs font-extrabold ${f.triggered ? "text-[var(--high)]" : "text-[var(--faint)]"}`}>{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0 flex-1"><b>{f.name}</b><span className="block text-xs leading-relaxed text-[var(--muted)]">{f.explanation}</span></span>
                <span className={`shrink-0 text-[10px] font-extrabold uppercase tracking-wider ${f.triggered ? "text-[var(--high)]" : "text-[var(--faint)]"}`}>{f.triggered ? "● Triggered" : "○ Clear"}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Explainable risk breakdown" subtitle="No black box: every point is traceable to a weighted, officer-reviewable flag. Tick the flags you confirm — they carry into your verification.">
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--line)] bg-[var(--surface-inset)] p-4">
          <ScoreRing score={record.risk.riskScore} level={record.risk.riskLevel} size={76} />
          <div className="min-w-0 flex-1">
            <p className="mono break-anywhere text-sm">Weighted triggered <b className="text-[var(--text)]">{record.risk.weightedTriggered}</b> ÷ weighted applicable <b className="text-[var(--text)]">{record.risk.weightedApplicable}</b> × 100 = <b className="text-[var(--brass2)]">{record.risk.riskScore}</b></p>
            <div className="mt-2.5 flex h-3 overflow-hidden rounded-full bg-[var(--surface-hover)]"><div className="bg-[linear-gradient(90deg,#fb923c,#fb4d5e)]" style={{ width: `${record.risk.weightedApplicable ? (record.risk.weightedTriggered / record.risk.weightedApplicable) * 100 : 0}%` }} /></div>
            <p className="mt-2 text-xs text-[var(--muted)]">{record.risk.triggeredCount}/{record.risk.applicableCount} flags triggered · AI confidence {record.risk.aiConfidence}% · Recommended action: <b className="text-[var(--text)]">{record.risk.actionRecommended}</b></p>
          </div>
          <RiskBadge level={record.risk.riskLevel} />
        </div>
        <ul className="mt-4 grid gap-2 md:grid-cols-2">
          {record.risk.flags.map((f) => (
            <li key={f.id} className={`rounded-xl border px-3.5 py-3 text-sm transition ${flags.includes(f.id) ? "border-[rgba(52,211,153,.5)] bg-[rgba(52,211,153,.06)]" : f.triggered ? "border-[rgba(251,146,60,.35)] bg-[var(--surface-inset)]" : "border-[rgba(30,58,92,.6)] bg-[var(--surface-inset)]"}`}>
              <label className="flex cursor-pointer items-start gap-2.5">
                <Checkbox className="mt-0.5" checked={flags.includes(f.id)} onChange={(e) => setFlags((c) => e.target.checked ? [...c, f.id] : c.filter((fid) => fid !== f.id))} />
                <span className="flex-1"><span className="flex flex-wrap items-center gap-2"><b>{f.name}</b><span className="chip !py-0">{f.category}</span></span>
                  <span className="mt-1 block text-xs leading-relaxed text-[var(--muted)]">{f.explanation}</span>
                  <span className="mt-2 flex items-center gap-2"><span className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--surface-hover)]"><span className="block h-full rounded-full" style={{ width: `${f.weight * 10}%`, background: f.triggered ? "#fb923c" : "#3fd2ea" }} /></span><span className="mono text-[11px] text-[var(--faint)]">weight {f.weight} · {f.triggered ? "triggered" : "not triggered"}</span></span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </Panel>

      <section className={`card relative overflow-hidden p-5 sm:p-6 ${locked ? "" : "gate-unlock !border-[color-mix(in_srgb,var(--ok)_55%,transparent)]"}`}>
        <div className={`pointer-events-none absolute inset-x-0 top-0 h-1 ${locked ? "bg-[linear-gradient(90deg,#f5c542,#fb923c)]" : "bg-[linear-gradient(90deg,#34d399,#3fd2ea)]"}`} />
        <div className="flex flex-wrap items-center gap-4">
          <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-xl text-[26px] ${locked ? "bg-[rgba(245,197,66,.13)] ring-1 ring-[rgba(245,197,66,.5)]" : "bg-[rgba(52,211,153,.13)] ring-1 ring-[rgba(52,211,153,.5)]"}`}>{locked ? "🔒" : "🔓"}</span>
          <div className="min-w-0 flex-1"><h2 className="text-[13px] font-extrabold uppercase tracking-[0.14em]">Mandatory officer verification gate</h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{locked ? "LOCKED — the draft Section 79(3)(b) notice cannot be generated until you confirm this verification. Saving a review alone does not unlock it." : "VERIFIED — verification confirmed. The DRAFT notice is now unlocked for this record."}</p></div>
          <span className={`rounded-full border px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider ${locked ? "border-[rgba(245,197,66,.5)] bg-[rgba(245,197,66,.1)] text-[var(--med)]" : "border-[rgba(52,211,153,.5)] bg-[rgba(52,211,153,.12)] text-[var(--ok)]"}`}>{record.review.verification}</span>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--faint)]">Officer decision<div className="mt-1.5"><SearchableSelect value={decision} onChange={setDecision} options={[{ value: "accept", label: "Accept AI classification" }, { value: "reject", label: "Reject AI classification" }, { value: "override", label: "Override / select another category" }, { value: "further", label: "Requires Further Examination" }, { value: "benign", label: "Benign / False Positive" }]} aria-label="Officer decision" /></div></label>
          <label className="text-xs font-bold uppercase tracking-wider text-[var(--faint)]">Final category<div className="mt-1.5"><SearchableSelect value={category} onChange={setCategory} options={CATEGORIES.map((c) => ({ value: c, label: c }))} aria-label="Final category" /></div></label>
        </div>
        <Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Officer remarks — grounds observed, evidence relied upon, reasons for override…" className="mt-3 min-h-24" />
        <p className="mt-2 text-xs text-[var(--muted)]">{flags.length} risk flag(s) confirmed above · these are recorded with your verification in the audit log.</p>
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <Button variant="outline" className="w-full sm:w-auto" onClick={() => void verify(false)}>Save review</Button>
          <Button variant="primary" className="w-full sm:w-auto" onClick={() => void verify(true)}>✓ Confirm verification</Button>
          <Button variant={locked ? "outline" : "primary"} className="w-full sm:w-auto" disabled={locked} onClick={() => void draftNotice()}>{locked ? "🔒 Draft Section 79(3)(b) Notice — locked" : "📄 Draft Section 79(3)(b) Notice"}</Button>
          {data.notice && !locked && <Link href={detailHref("notices", record.id)} className="btn-ghost w-full justify-center sm:w-auto">View drafted notice →</Link>}
        </div>
        {message && <p className="mt-4 rounded-xl border border-[rgba(63,210,234,.4)] bg-[rgba(63,210,234,.08)] px-3.5 py-2.5 text-sm text-[var(--cyan)]">{message}</p>}
      </section>
    </div>
  );
}
