import { rateLimit, readJsonBody } from "@/lib/guard";
import { appendAudit, getState } from "@/lib/store";
import { withSession } from "@/lib/session";

export async function GET(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("read", 180);
  if (limited) return limited;
  return Response.json({ targets: getState().monitoring });
  });
}

export async function POST(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("write", 40);
  if (limited) return limited;
  let body: { domain?: string };
  try {
    body = await readJsonBody(request, 4096);
  } catch {
    return Response.json({ error: "Invalid monitoring request." }, { status: 400 });
  }
  const state = getState();
  const target = state.monitoring.find((item) => item.domain === body.domain);
  if (!target) return Response.json({ error: "Domain is not on the watchlist." }, { status: 404 });

  target.checks += 1;
  target.lastCheckedAt = new Date().toISOString();
  const alerts = [];

  if (target.domain === "taskpay-checkout.shop" && target.checks === 2) {
    target.upiIds = ["rotated.mule@ybl"];
    alerts.push({
      id: `ALT-${target.domain}-upi`,
      at: target.lastCheckedAt,
      domain: target.domain,
      change: "Payment identifier changed from quickcash.help@ybl to rotated.mule@ybl.",
      severity: "critical" as const,
    });
  } else if (target.domain === "nse-wealthgrow.live" && target.checks === 2) {
    target.redirectTarget = "https://newdesk.wealthgrow-pay.live/upi";
    alerts.push({
      id: `ALT-${target.domain}-redir`,
      at: target.lastCheckedAt,
      domain: target.domain,
      change: "New redirect target observed: newdesk.wealthgrow-pay.live.",
      severity: "warning" as const,
    });
  } else if (target.domain === "earn-daily-tasks.xyz" && target.checks === 2) {
    target.status = "unavailable";
    alerts.push({
      id: `ALT-${target.domain}-down`,
      at: target.lastCheckedAt,
      domain: target.domain,
      change: "Site went down / became unavailable on re-check.",
      severity: "warning" as const,
    });
  } else {
    alerts.push({
      id: `ALT-${target.domain}-${target.checks}`,
      at: target.lastCheckedAt,
      domain: target.domain,
      change: "Re-check completed. No material change in IP, UPI, or redirect target.",
      severity: "info" as const,
    });
  }

  target.alerts.unshift(...alerts);
  appendAudit("monitor", "recheck", target.domain, alerts.map((item) => item.change).join(" "));
  return Response.json({ target });
  });
}
