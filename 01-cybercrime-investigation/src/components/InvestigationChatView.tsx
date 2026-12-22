"use client";

import React, { useState } from "react";
import {
  BookOpen,
  FileText,
  Languages,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  ChatMessage,
  Citation,
  DocTemplateType,
  InvestigationCase,
  UserRole,
} from "@/lib/types";

interface Props {
  activeCase: InvestigationCase;
  messages: ChatMessage[];
  role: UserRole;
  isSending: boolean;
  onSendMessage: (query: string) => Promise<void>;
  onSelectCitation: (citation: Citation) => void;
  onOpenDocDraft: (type: DocTemplateType) => void;
}

const QUICK_PROMPTS = [
  {
    lang: "EN",
    label: "Show top contacted numbers and mule bank transfers",
  },
  {
    lang: "TA",
    label: "இந்த வழக்கில் முக்கிய சந்தேக நபர்கள் மற்றும் வங்கி பரிமாற்றங்களைக் காட்டு",
  },
  {
    lang: "EN",
    label: "Correlate night-time calls with rapid bank debits",
  },
  {
    lang: "TA",
    label: "அடுத்து என்ன விசாரணை நடவடிக்கை எடுக்க வேண்டும்?",
  },
  {
    lang: "EN",
    label: "Show cross-case links for this case",
  },
  {
    lang: "EN",
    label: "What legal sections apply to this case?",
  },
  {
    lang: "EN",
    label: "Generate Section 94 BNSS notice to Airtel",
  },
  {
    lang: "EN",
    label: "Check passport and flight records (FR-7.4 refusal test)",
  },
];

export default function InvestigationChatView({
  activeCase,
  messages,
  role,
  isSending,
  onSendMessage,
  onSelectCitation,
  onOpenDocDraft,
}: Props) {
  const [input, setInput] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput("");
    await onSendMessage(trimmed);
  };

  return (
    <div className="flex h-[calc(100vh-11.5rem)] flex-col rounded-lg border border-[var(--border)] bg-[var(--surface)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            <Languages className="h-4 w-4" />
            Bilingual Grounded Investigation Chat · தமிழ் / English (FR-7.1 – FR-7.5)
          </div>
          <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Active Case Isolation: <span className="font-semibold text-[var(--text-primary)]">{activeCase.crimeNumber}</span>{" "}
            · Every factual claim carries a clickable source citation · Memory isolated per case (FR-11.3)
          </div>
        </div>
        <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
          Zero-Fabrication Citation Guard Active
        </span>
      </div>

      {/* Role Notice if Admin */}
      {role === "ADMIN" && (
        <div className="mx-4 mt-3 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
          <span>
            <strong>FR-1.3 Backend RBAC Active:</strong> You are currently in{" "}
            <strong>Administrator</strong> role. Administrators are blocked at the backend API (
            <code>403 Forbidden</code>) from running investigation queries. Try sending a query to
            observe backend enforcement, or switch back to <strong>Investigating Officer (IO)</strong>.
          </span>
        </div>
      )}

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-1.5 border-b border-[var(--border)] bg-[var(--surface-inset)] px-4 py-2.5">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p.label}
            type="button"
            disabled={isSending}
            onClick={() => onSendMessage(p.label)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
          >
            <span
              className={
                p.lang === "TA"
                  ? "rounded bg-[var(--accent-soft)] px-1 text-[9px] font-bold text-[var(--accent)]"
                  : "rounded bg-[var(--info-soft)] px-1 text-[9px] font-bold text-[var(--info)]"
              }
            >
              {p.lang}
            </span>
            <span className="max-w-[260px] truncate">{p.label}</span>
          </button>
        ))}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-6 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-[var(--accent)]" />
            <h3 className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
              Kaval AI Investigator Ready for {activeCase.crimeNumber}
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Ask any question in <strong>English</strong>, <strong>தமிழ் (Tamil)</strong>, or mixed
              Tanglish. Click any prompt chip above to inspect top suspects, mule bank flows,
              night-time call correlations, cross-case links, or legal provisions on request.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-lg border px-4 py-3 text-xs leading-relaxed ${
                  m.role === "user"
                    ? "border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--text-primary)]"
                    : m.isLegalAdvisory
                    ? "border-amber-500/50 bg-amber-950/25 text-[var(--text-primary)]"
                    : "border-[var(--border)] bg-[var(--surface-inset)] text-[var(--text-primary)]"
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-4 text-[10px] text-[var(--text-secondary)]">
                  <span className="font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {m.role === "user" ? "Investigating Officer" : "Kaval AI Investigator"}
                  </span>
                  <span className="font-mono">{m.timestamp}</span>
                </div>

                <div className="whitespace-pre-wrap">{m.content}</div>

                {/* Clickable Citations */}
                {m.citations.length > 0 && (
                  <div className="mt-3 border-t border-[var(--border)] pt-2.5">
                    <div className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--info)]">
                      <BookOpen className="h-3 w-3" />
                      Verified Source Citations (Click to Inspect Raw Record)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {m.citations.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onSelectCitation(c)}
                          className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] transition ${
                            c.isCrossCase
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                              : "border-[var(--info)] bg-[var(--info-soft)] text-[var(--info)] hover:bg-[var(--info-soft)]"
                          }`}
                        >
                          {c.isCrossCase ? `[Cross-Case: ${c.crimeNumber} · ` : "["}
                          File: {c.fileName}, Row {c.rowNumber}]
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {m.suggestedDocType && (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => onOpenDocDraft(m.suggestedDocType!)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Open DRAFT Document Generator / ஆவண வரைவு திறக்க
                    </button>
                  </div>
                )}

                {m.role === "assistant" && (
                  <div className="mt-2 font-mono text-[10px] text-[var(--text-muted)]">
                    Model: {m.modelVersion} · Lang: {m.language.toUpperCase()}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-[var(--border)] bg-[var(--surface-inset)] p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask in English or தமிழ் (e.g., 'Show top numbers', 'இந்த வழக்கின் வங்கி பரிமாற்றங்களைக் காட்டு', 'and the same number?')..."
          className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-fg)] transition hover:bg-[var(--accent-hover)] disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" />
          {isSending ? "Analyzing..." : "Ask"}
        </button>
      </form>
    </div>
  );
}
