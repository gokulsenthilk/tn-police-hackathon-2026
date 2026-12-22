import { currentSessionId } from "./session";

const WINDOW_MS = 60_000;

type Bucket = { count: number; resetAt: number };

const globalBuckets = globalThis as unknown as { kavalRate?: Map<string, Bucket> };

function buckets(): Map<string, Bucket> {
  globalBuckets.kavalRate ??= new Map();
  return globalBuckets.kavalRate;
}

export function rateLimit(key: string, limit: number): Response | null {
  const now = Date.now();
  const bucketKey = `${currentSessionId()}:${key}`;
  const current = buckets().get(bucketKey);
  if (!current || current.resetAt <= now) {
    buckets().set(bucketKey, { count: 1, resetAt: now + WINDOW_MS });
    return null;
  }
  current.count += 1;
  if (current.count > limit) {
    return Response.json({ error: "Too many requests. Wait a moment and try again." }, { status: 429 });
  }
  return null;
}

export async function readJsonBody<T>(request: Request, maxBytes = 32_768): Promise<T> {
  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > maxBytes) {
    throw new Error("Request body is too large.");
  }
  const text = await request.text();
  if (text.length > maxBytes) throw new Error("Request body is too large.");
  return JSON.parse(text) as T;
}

export function safeDownloadName(value: string, fallback: string): string {
  const cleaned = value.replace(/[^A-Za-z0-9._-]/g, "").slice(0, 80);
  return cleaned || fallback;
}
