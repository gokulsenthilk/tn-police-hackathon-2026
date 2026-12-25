"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Clock, MessageCircle, QrCode, ShieldAlert, Zap } from "lucide-react";
import { Button } from "@/components/ui";

export default function TestStoreBPage() {
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!modalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [modalOpen]);

  return (
    <div className="min-h-screen min-w-0 bg-[var(--bg)] text-[var(--text-primary)]">
      <div className="flex flex-wrap items-center justify-center gap-3 border-b border-amber-500/40 bg-[var(--accent)]/15 px-3 py-2.5 text-center text-xs font-medium text-amber-200 sm:px-4">
        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
          <ShieldAlert className="w-4 h-4" />
          AUTHORISED HACKATHON TEST STOREFRONT B (SINGLE-PAGE FLASH-DEAL LAYOUT)
        </span>
        <span>· Distinct DOM &amp; QR/WhatsApp Modal Structure for Agent 2 · Synthetic Test Data Only</span>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1 rounded border border-amber-500/40 bg-[var(--surface)] px-2.5 py-1 text-amber-300 hover:bg-[var(--surface-hover)] sm:min-h-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Kaval AI Command Center
        </Link>
      </div>

      {/* Single-Page Urgency Countdown Hero */}
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-10">
        <div className="space-y-4 rounded-xl border border-rose-500/40 bg-[var(--surface)] p-4 text-center sm:p-6">
          <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/20 px-3 py-1 text-xs font-semibold text-rose-300">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            FLASH DEAL COUNTDOWN: EXPIRES IN 08:42 · ONLY 2 LEFT!
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            TN Flash Luxury Watches
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-xl mx-auto">
            Swiss Chronograph Collector Edition — Original MRP ₹48,000 — Today&apos;s Flash Offer{" "}
            <span className="text-emerald-400 font-bold text-lg">₹1,999</span> (Instant Dispatch
            from Coimbatore Showroom · tn-flashwatches.store)
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              variant="danger"
              size="lg"
              className="w-full sm:w-auto"
              icon={<Zap className="w-4 h-4" />}
              onClick={() => setModalOpen(true)}
            >
              Claim Flash Deal & Open QR Checkout
            </Button>
            <a
              href="https://wa.me/919840112233"
              onClick={(e) => e.preventDefault()}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-600/20 px-4 py-3 text-xs font-semibold text-emerald-300 sm:w-auto"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp Order Desk: +91-9840112233
            </a>
          </div>
        </div>

        {/* Embedded QR & Off-Platform Contact Block (always in DOM for passive Agent 2 inspection) */}
        <section
          className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface-inset)] p-4 sm:p-6"
          data-upi="upi://pay?pa=flashwatch.tn@ybl&pn=TN%20Flash%20Watches&am=1999&cu=INR"
          data-contact="+91-9840112233"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-amber-400">
              <QrCode className="h-4 w-4 shrink-0" /> Instant QR / UPI Modal Settlement
            </h2>
            <span className="text-[11px] text-[var(--text-secondary)]">No Cart Required · Direct UPI Only</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-lg bg-[var(--bg)] border border-[var(--border)] p-4 space-y-2">
              <div className="font-semibold text-[var(--text-primary)]">Primary Flash-Sale UPI</div>
              <div className="font-mono-code text-amber-300 text-sm">flashwatch.tn@ybl</div>
              <div className="text-[var(--text-secondary)]">
                Backup Merchant UPI (if primary shows limit):{" "}
                <span className="font-mono-code text-emerald-300">megadeal.chennai@okaxis</span>
              </div>
              <a
                href="upi://pay?pa=flashwatch.tn@ybl&pn=TN%20Flash%20Watches&am=1999&cu=INR"
                className="block font-mono-code text-[11px] text-cyan-300 underline break-all"
              >
                upi://pay?pa=flashwatch.tn@ybl&amp;pn=TN%20Flash%20Watches&amp;am=1999&amp;cu=INR
              </a>
            </div>

            <div className="rounded-lg bg-[var(--bg)] border border-[var(--border)] p-4 space-y-2">
              <div className="font-semibold text-[var(--text-primary)]">Off-Platform Support Channels</div>
              <p className="text-[var(--text-secondary)]">
                WhatsApp VIP Desk: <span className="font-mono-code text-[var(--text-primary)]">+91-9840112233</span>
              </p>
              <p className="text-[var(--text-secondary)]">
                Telegram VIP Channel:{" "}
                <a
                  href="https://t.me/tn_flash_vip"
                  onClick={(e) => e.preventDefault()}
                  className="font-mono-code text-cyan-300 underline"
                >
                  @tn_flash_vip
                </a>
              </p>
              <p className="text-[var(--text-secondary)]">
                Support Email: <span className="font-mono-code">vip@tn-flashwatches.store</span>
              </p>
            </div>
          </div>
        </section>

        {modalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 sm:items-center"
            onClick={() => setModalOpen(false)}
          >
            <div
              className="w-full max-w-md space-y-4 rounded-xl border border-amber-500/40 bg-[var(--surface)] p-5 sm:p-6"
              onClick={(event) => event.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="qr-modal-title"
            >
              <h3 id="qr-modal-title" className="text-lg font-bold text-[var(--text-primary)]">Scan &amp; Pay QR Modal (Test Only)</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Synthetic checkout modal for Agent 2 inspection. Pay ₹1,999 to{" "}
                <code className="text-amber-300">flashwatch.tn@ybl</code> or backup{" "}
                <code className="text-emerald-300">megadeal.chennai@okaxis</code>.
              </p>
              <Button variant="outline" fullWidth onClick={() => setModalOpen(false)}>
                Close Test Modal
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
