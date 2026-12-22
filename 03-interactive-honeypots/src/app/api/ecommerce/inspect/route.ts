import { NextRequest, NextResponse } from "next/server";
import { runAdaptiveDomInspection } from "@/lib/ecommerce-agent";

const FALLBACK_SNAPSHOTS: Record<"store-a" | "store-b", string> = {
  "store-a": `
    <h1>Chennai Electronics Mega Deal</h1>
    <div>Step 1 Catalog -> Step 2 Cart -> Step 3 UPI/Bank Checkout</div>
    <p>Warehouse: T. Nagar, Chennai. Clearance iPhone 16 Pro Rs 24,999. Pay Rs 2,500 advance to UPI megadeal.chennai@okaxis or IMPS A/C 50100482917462 IFSC HDFC0001842 (Vikram Enterprises).</p>
    <a href="upi://pay?pa=megadeal.chennai@okaxis&pn=Vikram%20Enterprises&am=2500&cu=INR">Scan & Pay QR</a>
    <form>Seller Enquiry Form — support email orders@chennai-megadeal.shop — phone +91-9840112233 — Telegram @chennai_megadeal_desk</form>
  `,
  "store-b": `
    <h1>TN Flash Luxury Watches</h1>
    <div>Countdown: Flash Deal Expires in 08:42 — Only 2 Left!</div>
    <div data-upi="upi://pay?pa=flashwatch.tn@ybl&pn=TN%20Flash%20Watches&am=1999&cu=INR">QR Modal Checkout: flashwatch.tn@ybl or backup UPI megadeal.chennai@okaxis</div>
    <a href="https://wa.me/919840112233">WhatsApp Order Desk +91-9840112233</a>
    <a href="https://t.me/tn_flash_vip">Telegram VIP @tn_flash_vip</a>
    <p>Claimed showroom: Coimbatore. Contact: vip@tn-flashwatches.store</p>
  `,
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const storeParam =
      (req.nextUrl.searchParams.get("store") as "store-a" | "store-b" | null) ??
      body?.storeId ??
      "store-a";
    const storeId: "store-a" | "store-b" = storeParam === "store-b" ? "store-b" : "store-a";
    const caseRef: string = body?.caseRef ?? "TN-CCW-2026-0412";
    const storePath = `/test-stores/${storeId}`;

    const origin = req.nextUrl.origin || "http://127.0.0.1:3003";
    let htmlContent = "";

    try {
      const res = await fetch(`${origin}${storePath}`, {
        headers: { "User-Agent": "KavalAI-Agent2-AdaptiveInspector/1.0" },
        cache: "no-store",
      });
      if (res.ok) {
        htmlContent = await res.text();
      }
    } catch {
      // Fallback handled below
    }

    if (!htmlContent || htmlContent.length < 100) {
      htmlContent = FALLBACK_SNAPSHOTS[storeId];
    }

    const run = runAdaptiveDomInspection({
      storeId,
      storeUrl: storePath,
      htmlContent,
      caseRef,
    });

    return NextResponse.json(run);
  } catch (err) {
    return NextResponse.json(
      { error: "Adaptive E-Commerce inspection failed", detail: String(err) },
      { status: 500 }
    );
  }
}
