import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const ollamaEndpoint = req.nextUrl.searchParams.get("ollama") || "http://127.0.0.1:11434";
  let ollamaReachable = false;
  let models: string[] = [];

  try {
    const u = new URL(ollamaEndpoint);
    if (u.hostname === "127.0.0.1" || u.hostname === "localhost") {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${ollamaEndpoint.replace(/\/$/, "")}/api/tags`, {
        signal: controller.signal,
      });
      clearTimeout(t);
      if (res.ok) {
        const json = await res.json();
        ollamaReachable = true;
        models = Array.isArray(json?.models)
          ? json.models.map((m: { name?: string }) => String(m.name || ""))
          : [];
      }
    }
  } catch {
    ollamaReachable = false;
  }

  return NextResponse.json({
    ok: true,
    mode: "OFFLINE_LOCAL_ONLY",
    loopbackEnforced: true,
    ollamaReachable,
    models,
  });
}
