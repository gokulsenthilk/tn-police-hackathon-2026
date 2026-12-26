"use client";

import React, { useMemo, useState } from "react";
import { PhoneCall } from "lucide-react";
import { buildTelecomWorkbench } from "@/lib/telecomWorkbench";
import { Citation, InvestigationCase } from "@/lib/types";
import { Button, SearchInput } from "@/components/ui";

interface Props {
  activeCase: InvestigationCase;
  onSelectCitation: (citation: Citation) => void;
  onOpenCaseFiles?: () => void;
}

function formatDuration(sec: number | null | undefined): string {
  if (sec == null) return "—";
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s > 0 ? `${m}m ${s}s` : `${m}m`;
}

export default function TelecomWorkbenchView({ activeCase, onSelectCitation, onOpenCaseFiles }: Props) {
  const model = useMemo(() => buildTelecomWorkbench(activeCase), [activeCase]);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const logs = model.logs.filter((row) =>
    !q
      ? true
      : [row.timestamp, row.direction, row.callingNumber, row.calledNumber, row.towerOrLocation, row.ipAddress]
          .join(" ")
          .toLowerCase()
          .includes(q)
  );
  const maxDir = Math.max(model.kpis.incoming, model.kpis.outgoing, model.kpis.sms, 1);

  if (model.logs.length === 0 && model.directory.length === 0) {
    return (
      <div className="k-panel p-6 text-center">
        <PhoneCall className="mx-auto h-8 w-8 text-[var(--accent)]" />
        <h2 className="mt-3 text-base font-bold text-[var(--text-primary)]">
          No phone or call records added to this case yet
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
          Upload Call Detail Records (CDR), SIM Owner forms (CAF), or Internet Logs (IPDR) in Case Files to see top callers, devices, and cell tower activity here.
        </p>
        {onOpenCaseFiles && (
          <div className="mt-4">
            <Button variant="primary" size="sm" onClick={onOpenCaseFiles}>
              Go to Case Files
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="k-panel overflow-hidden">
        <div className="px-4 py-4">
          <div className="k-section-eyebrow flex-wrap">
            <PhoneCall className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Phone & Call Records</span>
            <span className="text-[var(--border-strong)]">·</span>
            <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
              தொலைபேசி & அழைப்பு பதிவுகள்
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
            Summary of call records (CDR), SIM owner details (CAF), mobile device IDs (IMEI), cell towers, and internet logs (IPDR).
          </p>
        </div>
        <div className="k-kpi-strip k-kpi-strip-workbench">
          {[
            ["Phone Numbers", model.kpis.uniquePhones],
            ["Call Records", model.kpis.cdrCount],
            ["Incoming Calls", model.kpis.incoming],
            ["Outgoing Calls", model.kpis.outgoing],
            ["SMS / Internet", `${model.kpis.sms} / ${model.kpis.dataSessions}`],
            ["Devices / SIMs", `${model.kpis.uniqueImeis} / ${model.kpis.uniqueImsis}`],
            ["Towers / IPs", `${model.kpis.uniqueTowers} / ${model.kpis.uniqueIps}`],
          ].map(([label, value]) => (
            <div key={String(label)} className="k-kpi-cell">
              <div className="k-kpi-label">{label}</div>
              <div className="k-kpi-value">{value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="k-panel overflow-hidden p-4">
        <div className="k-section-eyebrow mb-3">Call Activity & Top Contacted Numbers</div>
        {[
          ["Incoming Calls", model.kpis.incoming],
          ["Outgoing Calls", model.kpis.outgoing],
          ["SMS Messages", model.kpis.sms],
        ].map(([label, value]) => (
          <div key={String(label)} className="mb-2">
            <div className="mb-1 flex justify-between text-xs">
              <span>{label}</span>
              <span className="font-mono font-semibold">{value}</span>
            </div>
            <div className="h-2 overflow-hidden rounded bg-[var(--surface-inset)]">
              <div className="h-full bg-[var(--accent)]" style={{ width: `${(Number(value) / maxDir) * 100}%` }} />
            </div>
          </div>
        ))}
        <div className="mt-4 space-y-2">
          {model.rankings.slice(0, 5).map((r) => (
            <button
              key={r.number}
              type="button"
              className="block w-full rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-2.5 text-left text-xs transition hover:border-[var(--accent)]"
              onClick={() => onSelectCitation(r.sampleCitation)}
            >
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="font-mono font-semibold text-[var(--text-primary)]">{r.number}</span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {r.callCount} calls · {formatDuration(r.totalDurationSec)}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{r.subscriberName}</div>
              <div className="mt-1 font-mono text-[10px] text-[var(--info)]">
                Proof: {r.sampleCitation.fileName} (Row {r.sampleCitation.rowNumber})
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">Phone Owners & Devices (SIM / IMEI)</span>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-[var(--border)] md:hidden">
          {model.directory.map((d) => (
            <div key={`m-${d.phoneNumber}`} className="space-y-1.5 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-semibold text-[var(--text-primary)]">{d.phoneNumber}</span>
                <span className="k-badge">{d.operator}</span>
              </div>
              <div className="text-[var(--text-primary)]">
                {d.subscriberName} <span className="text-[var(--text-muted)]">({d.cafStatus})</span>
              </div>
              <div className="grid grid-cols-1 gap-1 font-mono text-[11px] text-[var(--text-secondary)]">
                <span className="break-all">Device ID (IMEI): {d.imei}</span>
                <span className="break-all">SIM ID (IMSI): {d.imsi}</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                <span className="text-[var(--text-secondary)]">Linked Bank Accounts: {d.linkedAccounts}</span>
                <button
                  type="button"
                  className="font-mono text-[10.5px] text-[var(--info)] hover:underline"
                  onClick={() => onSelectCitation(d.citation)}
                >
                  Proof: {d.citation.fileName} (Row {d.citation.rowNumber})
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="table-scroll hidden md:block">
          <table className="k-table">
            <thead>
              <tr>
                <th>Phone Number</th>
                <th>SIM Owner (CAF)</th>
                <th>Network</th>
                <th>Device ID (IMEI)</th>
                <th>SIM ID (IMSI)</th>
                <th>Linked Accounts</th>
                <th>Proof</th>
              </tr>
            </thead>
            <tbody>
              {model.directory.map((d) => (
                <tr key={d.phoneNumber}>
                  <td className="whitespace-nowrap font-mono">{d.phoneNumber}</td>
                  <td>
                    <div>{d.subscriberName}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{d.cafStatus}</div>
                  </td>
                  <td>{d.operator}</td>
                  <td className="font-mono text-[11px]">{d.imei}</td>
                  <td className="font-mono text-[11px]">{d.imsi}</td>
                  <td>{d.linkedAccounts}</td>
                  <td>
                    <button type="button" className="font-mono text-[10px] text-[var(--info)] hover:underline" onClick={() => onSelectCitation(d.citation)}>
                      {d.citation.fileName} (Row {d.citation.rowNumber})
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">Call, Cell Tower & Internet Log</span>
        </div>
        <div className="p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Search by phone number, tower location, or IP address" />
        </div>

        {/* Mobile Cards */}
        <div className="divide-y divide-[var(--border)] md:hidden">
          {logs.map((row) => (
            <div key={`m-${row.id}`} className="space-y-1.5 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-[var(--accent)]">{row.timestamp}</span>
                <span className="k-badge k-badge-info">{row.direction}</span>
              </div>
              <div className="break-all font-mono text-[11px] text-[var(--text-primary)]">
                {row.callingNumber} → {row.calledNumber}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--text-secondary)]">
                <span>Duration: {formatDuration(row.durationSec)}</span>
                <span>Tower: {row.towerOrLocation}</span>
                {row.ipAddress && row.ipAddress !== "—" && <span>IP: {row.ipAddress}</span>}
              </div>
              <button
                type="button"
                className="font-mono text-[10.5px] text-[var(--info)] hover:underline"
                onClick={() => onSelectCitation(row.citation)}
              >
                Proof: {row.citation.fileName} (Row {row.citation.rowNumber})
              </button>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="table-scroll hidden md:block">
          <table className="k-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Type</th>
                <th>From Number</th>
                <th>To Number</th>
                <th>Duration</th>
                <th>Tower / Location</th>
                <th>Internet IP</th>
                <th>Proof</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap font-mono text-[11px]">{row.timestamp}</td>
                  <td>{row.direction}</td>
                  <td className="font-mono text-[11px]">{row.callingNumber}</td>
                  <td className="font-mono text-[11px]">{row.calledNumber}</td>
                  <td className="whitespace-nowrap">{formatDuration(row.durationSec)}</td>
                  <td>{row.towerOrLocation}</td>
                  <td className="font-mono text-[11px]">{row.ipAddress}</td>
                  <td>
                    <button type="button" className="font-mono text-[10px] text-[var(--info)] hover:underline" onClick={() => onSelectCitation(row.citation)}>
                      {row.citation.fileName} (Row {row.citation.rowNumber})
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
