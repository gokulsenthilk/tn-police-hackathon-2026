"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { IS_STATIC_EXPORT, apiFetch, detailHref, downloadNotice } from "@/lib/client-api";

export default function NoticeDetailClient({ id }: { id: string }) {
  const [html, setHtml] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!id) {
      setError("Missing notice ID.");
      return;
    }
    void apiFetch(`/api/queue/${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!d.notice) setError("No draft notice yet. Confirm officer verification first.");
        else setHtml(d.notice.html);
      });
  }, [id]);
  if (error) {
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <p className="text-4xl">🔒</p>
        <p className="mt-3 font-extrabold">Notice still locked</p>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">{error}</p>
        <Link href={detailHref("queue", id)} className="btn-primary mt-5">Open evidence record →</Link>
      </div>
    );
  }
  if (!html) {
    return <div className="card p-10 text-center text-sm text-[var(--muted)]"><span className="blink text-[var(--cyan)]">●</span> Loading draft notice…</div>;
  }
  return (
    <div className="space-y-5">
      <section className="card no-print relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-[rgba(52,211,153,.1)] blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-4">
          <span className="grid h-13 w-13 shrink-0 place-items-center rounded-xl bg-[rgba(52,211,153,.13)] p-3 text-[24px] ring-1 ring-[rgba(52,211,153,.5)]">🔓</span>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Officer verified · Gate unlocked</p>
            <h2 className="mt-1.5 text-[24px] font-extrabold tracking-tight">Draft Section 79(3)(b) Notice</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">DRAFT watermarked throughout. This is a draft for authorised review — it is not issued until signed through official channels.</p>
          </div>
        </div>
        <div className="relative mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <Button variant="primary" className="w-full sm:w-auto" onClick={() => window.print()}>🖨 Print / Save as PDF</Button>
          {IS_STATIC_EXPORT ? (
            <>
              <Button variant="outline" className="w-full sm:w-auto" onClick={() => downloadNotice(id, "html")}>↓ Download HTML</Button>
              <Button variant="outline" className="w-full sm:w-auto" onClick={() => downloadNotice(id, "doc")}>↓ Download DOC</Button>
            </>
          ) : (
            <>
              <a href={`/api/notice?id=${encodeURIComponent(id)}&format=html`} className="ui-btn ui-btn-outline w-full sm:w-auto">↓ Download HTML</a>
              <a href={`/api/notice?id=${encodeURIComponent(id)}&format=doc`} className="ui-btn ui-btn-outline w-full sm:w-auto">↓ Download DOC</a>
            </>
          )}
          <Link href={detailHref("queue", id)} className="ui-btn ui-btn-ghost w-full sm:w-auto">← Evidence record</Link>
        </div>
      </section>
      <div className="relative">
        <span className="no-print pointer-events-none absolute -top-3 left-5 z-10 rounded-full border border-[rgba(251,77,94,.55)] bg-[var(--crit-soft)] px-3 py-1 text-[10px] font-extrabold tracking-[0.2em] text-[var(--crit)]">DRAFT — NOT ISSUED</span>
        <iframe title="Draft notice preview" srcDoc={html} className="print-sheet h-[min(82dvh,720px)] min-h-[420px] w-full max-w-full rounded-xl border border-[var(--line2)] bg-white shadow-[0_30px_70px_-30px_rgba(0,0,0,.9)]" />
      </div>
    </div>
  );
}
