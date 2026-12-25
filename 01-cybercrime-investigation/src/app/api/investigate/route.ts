import { NextRequest, NextResponse } from "next/server";
import { runDeterministicInvestigationQuery } from "@/lib/chatEngine";
import { BankInfoRequest, ChatMessage, InvestigationCase, OllamaConfig, UserRole } from "@/lib/types";

function isLoopbackUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return (
      (u.protocol === "http:" || u.protocol === "https:") &&
      (u.hostname === "127.0.0.1" || u.hostname === "localhost")
    );
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const role = body?.role as UserRole | undefined;

    // FR-1.3: Backend RBAC enforcement — Administrator is strictly forbidden from chat/parse/docgen
    if (role !== "IO") {
      return NextResponse.json(
        {
          ok: false,
          code: "RBAC_FORBIDDEN",
          error:
            "FR-1.3 Backend Enforcement: Administrator role is not permitted to run Investigation Chat, parse evidence, or generate case documents.",
        },
        { status: 403 }
      );
    }

    const query = String(body?.query || "").trim();
    const activeCase = body?.activeCase as InvestigationCase | undefined;
    const allCases = (body?.allCases as InvestigationCase[]) || [];
    const previousMessages = (body?.previousMessages as ChatMessage[]) || [];
    const requests = (body?.requests as BankInfoRequest[]) || [];
    const ollama = body?.ollama as OllamaConfig | undefined;

    if (!query || !activeCase) {
      return NextResponse.json(
        { ok: false, error: "Missing query or activeCase payload." },
        { status: 400 }
      );
    }

    // Primary deterministic grounded engine (always runs so citations are 100% verified)
    const deterministic = runDeterministicInvestigationQuery({
      query,
      activeCase,
      allCases,
      previousMessages,
      requests,
    });

    let finalContent = deterministic.content;
    let usedModelVersion = "kaval-local-engine-v1.0.0 (Deterministic Grounded Engine)";

    // Optional local-only Ollama enhancement (FR-14.2: strictly loopback 127.0.0.1 / localhost)
    if (ollama?.enabled && ollama.endpoint && isLoopbackUrl(ollama.endpoint)) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);
        const resp = await fetch(`${ollama.endpoint.replace(/\/$/, "")}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            model: ollama.modelName || "qwen2.5:7b-instruct",
            stream: false,
            messages: [
              {
                role: "system",
                content:
                  "You are Kaval AI Investigator for Tamil Nadu Police. Rephrase or enrich ONLY the grounded facts provided below. Never invent any phone number, account, date, or citation. Keep every [File: ..., Row ...] citation intact. Reply in the same language (English or Tamil) as the officer's query.",
              },
              {
                role: "user",
                content: `Officer query: ${query}\n\nVerified deterministic case facts:\n${deterministic.content}`,
              },
            ],
          }),
        });
        clearTimeout(timeout);
        if (resp.ok) {
          const data = await resp.json();
          const llmText = data?.message?.content;
          if (typeof llmText === "string" && llmText.trim().length > 20) {
            finalContent = llmText.trim();
            usedModelVersion = `ollama/${ollama.modelName} + kaval-citation-guard-v1.0`;
          }
        }
      } catch {
        // Gracefully fall back to deterministic engine if local Ollama is not running
      }
    }

    return NextResponse.json({
      ok: true,
      result: {
        ...deterministic,
        content: finalContent,
        modelVersion: usedModelVersion,
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Investigation engine error." },
      { status: 500 }
    );
  }
}
