import { AsyncLocalStorage } from "node:async_hooks";
import { randomBytes } from "node:crypto";

const COOKIE = "kaval_sid";
const SESSION_RE = /^[a-f0-9]{32}$/;
const sessionAls = new AsyncLocalStorage<string>();

export function currentSessionId(): string {
  return sessionAls.getStore() ?? "anonymous";
}

(globalThis as unknown as { __kavalSessionIdProvider?: () => string }).__kavalSessionIdProvider =
  currentSessionId;

export function runWithSessionId<T>(sessionId: string, handler: () => T): T {
  return sessionAls.run(sessionId, handler);
}

function readCookie(request: Request): string | null {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === COOKIE) return rest.join("=");
  }
  return null;
}

export async function withSession(
  request: Request,
  handler: () => Promise<Response> | Response,
): Promise<Response> {
  const existing = readCookie(request);
  const sessionId = existing && SESSION_RE.test(existing) ? existing : randomBytes(16).toString("hex");
  const response = await sessionAls.run(sessionId, handler);
  if (existing !== sessionId) {
    response.headers.append(
      "Set-Cookie",
      `${COOKIE}=${sessionId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`,
    );
  }
  return response;
}
