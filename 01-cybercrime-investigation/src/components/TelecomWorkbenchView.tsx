"use client";

import React, { useMemo, useState } from "react";
import { PhoneCall } from "lucide-react";
import { buildTelecomWorkbench } from "@/lib/telecomWorkbench";
import { Citation, InvestigationCase } from "@/lib/types";
import { SearchInput } from "@/components/ui";

interface Props {
  activeCase: InvestigationCase;
  onSelectCitation: (citation: Citation) => void;
}

export default function TelecomWorkbenchView({ activeCase, onSelectCitation }: Props) {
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

  return (
    <div className="min-w-0 space-y-4">
      <div className="k-panel overflow-hidden">
        <div className="px-4 py-4">
          <div className="k-section-eyebrow">
            <PhoneCall className="h-3.5 w-3.5" />
            Telecom Investigation
            <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
              தொலைத்தொடர்பு விசாரணை
            </span>
          </div>
        </div>
        <div className="k-kpi-strip k-kpi-strip-workbench">
          {[
            ["Unique Numbers", model.kpis.uniquePhones],
            ["CDR Records", model.kpis.cdrCount],
            ["Incoming", model.kpis.incoming],
            ["Outgoing", model.kpis.outgoing],
            ["SMS / Data", `${model.kpis.sms} / ${model.kpis.dataSessions}`],
            ["IMEI / IMSI", `${model.kpis.uniqueImeis} / ${model.kpis.uniqueImsis}`],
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
        <div className="k-section-eyebrow mb-3">Incoming vs Outgoing Breakdown</div>
        {[
          ["Incoming", model.kpis.incoming],
          ["Outgoing", model.kpis.outgoing],
          ["SMS", model.kpis.sms],
        ].map(([label, value]) => (
          <div key={String(label)} className="mb-2">
            <div className="mb-1 flex justify-between text-xs">
              <span>{label}</span>
              <span>{value}</span>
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
              className="block w-full rounded-lg border border-[var(--border)] p-2 text-left text-xs"
              onClick={() => onSelectCitation(r.sampleCitation)}
            >
              <span className="font-semibold">{r.number}</span> · {r.subscriberName} · {r.callCount} calls · {r.totalDurationSec}s
              <div className="font-mono text-[10px] text-[var(--info)]">
                [{r.sampleCitation.fileName}, Row {r.sampleCitation.rowNumber}]
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head"><span className="k-section-eyebrow">Subscriber / CAF & Device Directory</span></div>
        <div className="table-scroll">
          <table className="k-table">
            <thead>
              <tr>
                <th>Number</th>
                <th>Subscriber / CAF</th>
                <th>Operator</th>
                <th>IMEI</th>
                <th>IMSI</th>
                <th>Linked Accounts</th>
                <th>Citation</th>
              </tr>
            </thead>
            <tbody>
              {model.directory.map((d) => (
                <tr key={d.phoneNumber}>
                  <td className="whitespace-nowrap">{d.phoneNumber}</td>
                  <td>
                    <div>{d.subscriberName}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">{d.cafStatus}</div>
                  </td>
                  <td>{d.operator}</td>
                  <td className="font-mono text-[11px]">{d.imei}</td>
                  <td className="font-mono text-[11px]">{d.imsi}</td>
                  <td>{d.linkedAccounts}</td>
                  <td>
                    <button type="button" className="font-mono text-[10px] text-[var(--info)]" onClick={() => onSelectCitation(d.citation)}>
                      [{d.citation.fileName}, Row {d.citation.rowNumber}]
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head"><span className="k-section-eyebrow">Tower / IPDR Log</span></div>
        <div className="p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Filter CDR / IPDR logs" />
        </div>
        <div className="table-scroll">
          <table className="k-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Direction</th>
                <th>Calling</th>
                <th>Called</th>
                <th>Duration</th>
                <th>Tower / Location</th>
                <th>IP</th>
                <th>Citation</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((row) => (
                <tr key={row.id}>
                  <td className="whitespace-nowrap">{row.timestamp}</td>
                  <td>{row.direction}</td>
                  <td>{row.callingNumber}</td>
                  <td>{row.calledNumber}</td>
                  <td>{row.durationSec ?? "—"}</td>
                  <td>{row.towerOrLocation}</td>
                  <td>{row.ipAddress}</td>
                  <td>
                    <button type="button" className="font-mono text-[10px] text-[var(--info)]" onClick={() => onSelectCitation(row.citation)}>
                      [{row.citation.fileName}, Row {row.citation.rowNumber}]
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
