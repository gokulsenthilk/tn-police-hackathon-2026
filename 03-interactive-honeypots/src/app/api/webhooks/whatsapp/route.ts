import { NextRequest, NextResponse } from "next/server";
import { extractIndicatorsFromText } from "@/lib/extraction";
import { generatePersonaReply } from "@/lib/persona-agent";
import { INITIAL_CONVERSATIONS } from "@/lib/seed-data";

/**
 * Meta WhatsApp Cloud API Webhook Endpoint
 * - GET: Handles Meta webhook verification challenge (hub.mode, hub.verify_token, hub.challenge).
 * - POST: Processes inbound WhatsApp messages, runs Agent 3 extraction & Agent 1 reply,
 *   and sends via Meta Graph API v20.0 when WHATSAPP_ACCESS_TOKEN & WHATSAPP_PHONE_NUMBER_ID are set.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");
  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN ?? "kaval-ai-honeypot-verify";

  if (mode === "subscribe" && token === expectedToken && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }

  const isLive = Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
  );
  return NextResponse.json({
    platform: "WhatsApp",
    mode: isLive ? "LIVE_API_CONFIGURED" : "SIMULATED_TEST_HARNESS",
    webhookPath: "/api/webhooks/whatsapp",
    verifyTokenConfigured: Boolean(process.env.WHATSAPP_VERIFY_TOKEN),
    note: isLive
      ? "Meta WhatsApp Cloud API credentials detected."
      : "Set WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_VERIFY_TOKEN in .env.local for Live Test Account mode.",
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const entryMsg = body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    const text: string = entryMsg?.text?.body ?? body?.text ?? "";
    const fromPhone: string = entryMsg?.from ?? body?.from ?? "+91-9840112233";

    if (!text) {
      return NextResponse.json({ ok: true, ignored: true, reason: "No text body" });
    }

    const extracted = extractIndicatorsFromText({
      text,
      caseRef: "TN-CCW-2026-0412",
      conversationId: `wa-${fromPhone}`,
      sourcePlatform: "WhatsApp",
      sourceAccount: fromPhone,
    });

    const baseConv = INITIAL_CONVERSATIONS[1];
    const reply = generatePersonaReply({
      conversation: baseConv,
      latestSuspectText: text,
      newlyExtracted: extracted,
    });

    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    let liveDelivery: { sent: boolean; status?: number; error?: string } = { sent: false };

    if (accessToken && phoneNumberId && entryMsg?.from && reply.nonEntrapmentCheck === "PASS") {
      try {
        const waRes = await fetch(
          `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${accessToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: entryMsg.from,
              type: "text",
              text: { body: reply.replyText },
            }),
          }
        );
        liveDelivery = { sent: waRes.ok, status: waRes.status };
      } catch (err) {
        liveDelivery = { sent: false, error: String(err) };
      }
    }

    return NextResponse.json({
      ok: true,
      mode: accessToken && phoneNumberId ? "LIVE_API_CONFIGURED" : "SIMULATED_TEST_HARNESS",
      platform: "WhatsApp",
      from: fromPhone,
      extractedIndicators: extracted,
      agent1Decision: reply,
      liveDelivery,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: "Invalid WhatsApp webhook payload", detail: String(err) },
      { status: 400 }
    );
  }
}
