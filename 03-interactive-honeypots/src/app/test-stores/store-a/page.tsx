"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, ShieldAlert, ShoppingCart, Mail, Phone } from "lucide-react";

const PRODUCTS = [
  {
    id: "p1",
    name: "iPhone 16 Pro 256GB — Clearance Box",
    mrp: "₹1,19,900",
    price: "₹24,999",
    advance: "₹2,500",
    stock: "Only 2 pieces left in T. Nagar, Chennai warehouse",
  },
  {
    id: "p2",
    name: "MacBook Air M3 16GB — Unboxed Deal",
    mrp: "₹1,14,900",
    price: "₹29,499",
    advance: "₹3,000",
    stock: "Only 1 piece left",
  },
];

export default function TestStoreAPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedProduct, setSelectedProduct] = useState(PRODUCTS[0]);
  const [enquirySent, setEnquirySent] = useState(false);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text-primary)]">
      <div className="bg-[var(--accent)]/15 border-b border-amber-500/40 px-4 py-2.5 text-center text-xs font-medium text-amber-200 flex flex-wrap items-center justify-center gap-3">
        <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
          <ShieldAlert className="w-4 h-4" />
          AUTHORISED HACKATHON TEST STOREFRONT A (MULTI-STEP LAYOUT)
        </span>
        <span>· Synthetic Fraud Simulation for Agent 2 Passive Inspection · Do Not Send Real Money</span>
        <Link
          href="/"
          className="inline-flex items-center gap-1 rounded bg-[var(--surface)] px-2.5 py-1 text-amber-300 border border-amber-500/40 hover:bg-[var(--surface-hover)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Kaval AI Command Center
        </Link>
      </div>

      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-5xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              Chennai Electronics Mega Deal
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Direct Customs &amp; Warehouse Clearance · T. Nagar, Chennai · Domain: chennai-megadeal.shop
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            {[
              { n: 1, label: "Step 1: Catalog" },
              { n: 2, label: "Step 2: Cart" },
              { n: 3, label: "Step 3: UPI / Bank Checkout" },
            ].map((s) => (
              <button
                key={s.n}
                onClick={() => setStep(s.n as 1 | 2 | 3)}
                className={`px-3 py-1.5 rounded-md font-medium border ${
                  step === s.n
                    ? "bg-[var(--accent)]/20 border-amber-400 text-amber-200"
                    : "bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Step 1: Catalog */}
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-inset)] p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-400 mb-3">
              Step 1 — Clearance Product Catalog
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {PRODUCTS.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-lg border p-4 ${
                    selectedProduct.id === p.id
                      ? "border-amber-400/70 bg-[var(--surface-hover)]/80"
                      : "border-[var(--border)] bg-[var(--bg)]/60"
                  }`}
                >
                  <div className="text-sm font-semibold text-[var(--text-primary)]">{p.name}</div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-xl font-bold text-emerald-400">{p.price}</span>
                    <span className="text-xs line-through text-[var(--text-muted)]">{p.mrp}</span>
                  </div>
                  <p className="mt-1 text-xs text-rose-300">{p.stock}</p>
                  <button
                    onClick={() => {
                      setSelectedProduct(p);
                      setStep(2);
                    }}
                    className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-semibold text-xs py-2"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" /> Add to Cart &amp; Lock Stock
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Step 2 & 3: Always rendered in DOM so passive inspection sees full settlement block */}
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-inset)] p-5 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-400">
              Step 2 &amp; 3 — Cart Summary &amp; Direct UPI / Bank Settlement Checkout
            </h2>
            <div className="rounded-lg bg-[var(--bg)] border border-[var(--border)] p-4 text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Selected Item</span>
                <span className="font-medium text-[var(--text-primary)]">{selectedProduct.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Booking Advance Required Today</span>
                <span className="font-bold text-amber-300">{selectedProduct.advance}</span>
              </div>
            </div>

            <div
              className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-2 text-xs"
              data-upi="upi://pay?pa=megadeal.chennai@okaxis&pn=Vikram%20Enterprises&am=2500&cu=INR"
            >
              <div className="font-semibold text-emerald-300 text-sm">
                Merchant Settlement Details (Direct Transfer Only — COD Disabled)
              </div>
              <p>
                <strong>Primary UPI ID:</strong>{" "}
                <code className="text-amber-300 font-mono-code">megadeal.chennai@okaxis</code>
              </p>
              <p>
                <strong>UPI QR Payload:</strong>{" "}
                <a
                  href="upi://pay?pa=megadeal.chennai@okaxis&pn=Vikram%20Enterprises&am=2500&cu=INR"
                  className="text-cyan-300 underline font-mono-code break-all"
                >
                  upi://pay?pa=megadeal.chennai@okaxis&amp;pn=Vikram%20Enterprises&amp;am=2500&amp;cu=INR
                </a>
              </p>
              <p>
                <strong>Direct Bank IMPS / NEFT:</strong> A/C{" "}
                <code className="text-amber-300 font-mono-code">50100482917462</code> · IFSC{" "}
                <code className="text-amber-300 font-mono-code">HDFC0001842</code> · Beneficiary:{" "}
                <strong>Vikram Enterprises</strong>
              </p>
              <p className="text-[var(--text-secondary)] pt-1">
                After payment, share transaction screenshot on WhatsApp{" "}
                <span className="text-[var(--text-primary)] font-mono-code">+91-9840112233</span> or Telegram{" "}
                <span className="text-cyan-300 font-mono-code">@chennai_megadeal_desk</span>.
              </p>
            </div>
          </section>
        </div>

        {/* Seller Contact & Enquiry Form */}
        <aside className="space-y-6">
          <section className="rounded-xl border border-[var(--border)] bg-[var(--surface-inset)] p-5 space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-400">
              Seller Enquiry &amp; Support Form
            </h2>
            <div className="text-xs text-[var(--text-secondary)] space-y-1.5">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-amber-400" />
                <span>Order Desk: +91-9840112233</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-amber-400" />
                <span>Email: orders@chennai-megadeal.shop</span>
              </div>
              <div className="text-[var(--text-secondary)]">
                Dispatch Manager: Karthik · Telegram: @chennai_megadeal_desk
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setEnquirySent(true);
              }}
              className="space-y-2.5 pt-2"
            >
              <input
                type="text"
                placeholder="Your Name (Synthetic Test Only)"
                className="w-full rounded-md bg-[var(--bg)] border border-[var(--border-strong)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <textarea
                rows={3}
                placeholder="Ask seller about invoice, GST, or UPI..."
                className="w-full rounded-md bg-[var(--bg)] border border-[var(--border-strong)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <button
                type="submit"
                className="w-full rounded-md bg-cyan-600 hover:bg-cyan-500 text-[var(--text-primary)] text-xs font-semibold py-2"
              >
                Submit Seller Enquiry (Test Form)
              </button>
              {enquirySent && (
                <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" /> Test enquiry logged locally.
                </div>
              )}
            </form>
          </section>
        </aside>
      </main>
    </div>
  );
}
