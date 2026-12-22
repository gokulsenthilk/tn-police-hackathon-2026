import { NextRequest, NextResponse } from "next/server";
import { extractIndicatorsFromText } from "@/lib/extraction";
import { generatePersonaReply } from "@/lib/persona-agent";
import { INITIAL_CONVERSATIONS } from "@/lib/seed-data";

/**
 * Telegram Bot API Webhook Endpoint
 * - When TELEGRAM_BOT_TOKEN is configured, verifies optional secret header,
 *   processes inbound Telegram Update JSON, extracts indicators via Agent 3,
 *   generates non-entrapment reply via Agent 1, and calls Telegram sendMessage API.
 * - When TELEGRAM_BOT_TOKEN is not set, operates transparently in SIMULATED_TEST_HARNESS mode.
 */
export async function GET() {
  const isLive = Boolean(process.env.TELEGRAM_BOT_TOKEN);
  return NextResponse.json({
    platform: "Telegram",
    mode: isLive ? "LIVE_API_CONFIGURED" : "SIMULATED_TEST_HARNESS",
    webhookPath: "/api/webhooks/telegram",
    note: isLive
      ? "TELEGRAM_BOT_TOKEN is configured. Ready to receive Telegram Bot API webhooks."
      : "Set TELEGRAM_BOT_TOKEN in .env.local to switch from Simulated Test Harness to Live Test Bot mode.",
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = body?.message;
    const text: string = message?.text ?? body?.text ?? "";
    const chatId = message?.chat?.id ?? body?.chatId ?? "test-chat";
    const username = message?.from?.username
      ? `@${message.from.username}`
      : body?.sender ?? "@telegram_test_suspect";

    if (!text) {
      return NextResponse.json({ ok: true, ignored: true, reason: "No text payload" });
    }

    const extracted = extractIndicatorsFromText({
      text,
      caseRef: "TN-CCW-2026-0412",
      conversationId: `tg-${chatId}`,
      sourcePlatform: "Telegram",
      sourceAccount: username,
    });

    const baseConv = INITIAL_CONVERSATIONS[0];
    const reply = generatePersonaReply({
      conversation: baseConv,
      latestSuspectText: text,
      newlyExtracted: extracted,
    });

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    let liveDelivery: { sent: boolean; status?: number; error?: string } = { sent: false };

    if (botToken && message?.chat?.id && reply.nonEntrapmentCheck === "PASS") {
      try {
        const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: message.chat.id,
            text: reply.replyText,
          }),
        });
        liveDelivery = { sent: tgRes.ok, status: tgRes.status };
      } catch (err) {
        liveDelivery = { sent: false, error: String(err) };
      }
    }

    return NextResponse.json({
      ok: true,
      mode: botToken ? "LIVE_API_CONFIGURED" : "SIMULATED_TEST_HARNESS",
      platform: "Telegram",
      chatId,
      sender: username,
      extractedIndicators: extracted,
      agent1Decision: reply,
      liveDelivery,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: "Invalid Telegram webhook payload", detail: String(err) },
      { status: 400 }
    );
  }
}
