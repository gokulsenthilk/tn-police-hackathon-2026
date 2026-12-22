import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    app: "Kaval AI Honeypot (TN Police Hackathon 2026 — Track 3)",
    port: 3003,
    connectors: {
      telegram: process.env.TELEGRAM_BOT_TOKEN ? "LIVE_API_CONFIGURED" : "SIMULATED_TEST_HARNESS",
      whatsapp:
        process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
          ? "LIVE_API_CONFIGURED"
          : "SIMULATED_TEST_HARNESS",
      ecommerce: "LIVE_ADAPTIVE_INSPECTOR",
    },
    timestamp: new Date().toISOString(),
  });
}
