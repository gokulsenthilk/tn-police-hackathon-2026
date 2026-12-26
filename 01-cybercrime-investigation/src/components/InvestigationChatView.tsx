"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  FileText,
  Languages,
  Link2,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  ChatMessage,
  Citation,
  DocTemplateType,
  InvestigationCase,
  UserRole,
} from "@/lib/types";
import { Button } from "@/components/ui";

interface Props {
  activeCase: InvestigationCase;
  messages: ChatMessage[];
  role: UserRole;
  uiLang?: "en" | "ta";
  isSending: boolean;
  onSendMessage: (query: string) => Promise<void>;
  onSelectCitation: (citation: Citation) => void;
  onOpenDocDraft: (type: DocTemplateType) => void;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

const QUICK_PROMPTS = [
  {
    lang: "EN",
    topic: "Money Trail",
    featured: true,
    label: "Where did the money go?",
  },
  {
    lang: "EN",
    topic: "Calls & Suspects",
    featured: true,
    label: "Show top contacted numbers and mule bank transfers",
  },
  {
    lang: "TA",
    topic: "தமிழ்",
    featured: true,
    label: "இந்த வழக்கில் முக்கிய சந்தேக நபர்கள் மற்றும் வங்கி பரிமாற்றங்களைக் காட்டு",
  },
  {
    lang: "EN",
    topic: "Missing Info",
    featured: true,
    label: "What is missing?",
  },
  {
    lang: "EN",
    topic: "Bank Replies",
    featured: true,
    label: "Which accounts are pending bank response?",
  },
  {
    lang: "EN",
    topic: "Notices",
    featured: true,
    label: "Generate Section 94 BNSS notice to Airtel",
  },
  {
    lang: "EN",
    topic: "Crypto",
    featured: false,
    label: "Show the crypto USDT wallet trail",
  },
  {
    lang: "EN",
    topic: "ATM",
    featured: false,
    label: "Which accounts had ATM withdrawals?",
  },
  {
    lang: "EN",
    topic: "Timeline",
    featured: false,
    label: "Correlate night-time calls with rapid bank debits",
  },
  {
    lang: "TA",
    topic: "தமிழ்",
    featured: false,
    label: "அடுத்து என்ன விசாரணை நடவடிக்கை எடுக்க வேண்டும்?",
  },
  {
    lang: "EN",
    topic: "Cross-Case",
    featured: false,
    label: "Show cross-case links for this case",
  },
  {
    lang: "EN",
    topic: "Legal",
    featured: false,
    label: "What legal sections apply to this case?",
  },
  {
    lang: "EN",
    topic: "Verification",
    featured: false,
    label: "Check passport and flight records",
  },
];

function stripSlopTokens(text: string): string {
  return text
    .replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]+\s*/u, "")
    .replace(/\s*\(FR-[0-9./–\-\sA-Za-z]*\)/g, "")
    .replace(/\s*Per FR-[0-9.]+,\s*/gi, " ")
    .replace(/\s*—\s*FR-[0-9.]+/gi, "")
    .trim();
}

function renderInlineTokens(
  text: string,
  citations: Citation[],
  onSelectCitation: (c: Citation) => void
): React.ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|\[File:\s*([^,\]]+),\s*Row\s*(\d+)\])/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const full = match[0];
    if (full.startsWith("**") && full.endsWith("**")) {
      const inner = full.slice(2, -2);
      const isCodeLike = /^(\+91|\d|AXIS-|YESB-|ICICI-|HDFC-|SBI-|Cr\.)/i.test(inner);
      parts.push(
        <strong
          key={`b-${match.index}`}
          className={
            isCodeLike
              ? "font-mono font-semibold text-[var(--text-primary)]"
              : "font-semibold text-[var(--text-primary)]"
          }
        >
          {inner}
        </strong>
      );
    } else if (match[2] && match[3]) {
      const fileName = match[2].trim();
      const rowNum = Number(match[3]);
      const matched = citations.find(
        (c) => c.fileName === fileName && c.rowNumber === rowNum
      );
      if (matched) {
        parts.push(
          <button
            key={`c-${match.index}`}
            type="button"
            onClick={() => onSelectCitation(matched)}
            className="ml-1.5 inline-flex max-w-full items-center break-all rounded border border-[var(--info)]/30 bg-[var(--info-soft)] px-1.5 py-0.5 align-baseline font-mono text-[10px] font-medium text-[var(--info)] transition hover:border-[var(--info)]"
            title={`Inspect ${fileName} row ${rowNum}`}
          >
            {fileName}:{rowNum}
          </button>
        );
      } else {
        parts.push(
          <span
            key={`cs-${match.index}`}
            className="ml-1 inline-flex items-center rounded border border-[var(--border)] bg-[var(--surface-inset)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]"
          >
            {fileName}:{rowNum}
          </span>
        );
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function FormattedBrief({
  content,
  citations,
  language,
  onSelectCitation,
}: {
  content: string;
  citations: Citation[];
  language: ChatMessage["language"];
  onSelectCitation: (c: Citation) => void;
}) {
  const lines = content.split("\n");
  const isTamil = language === "ta";

  return (
    <div
      lang={isTamil ? "ta" : "en"}
      className={`space-y-2 text-[12.5px] leading-relaxed text-[var(--text-secondary)] ${
        isTamil ? "font-ta text-[13px]" : ""
      }`}
    >
      {lines.map((rawLine, idx) => {
        const line = stripSlopTokens(rawLine);
        if (!line) return <div key={idx} className="h-1" />;

        // Italic footnote / disclaimer line (*Note: ...*)
        if (line.startsWith("*") && line.endsWith("*") && !line.startsWith("**")) {
          return (
            <p
              key={idx}
              className="mt-2 border-t border-[var(--border)] pt-2 text-[11px] italic text-[var(--text-muted)]"
            >
              {line.slice(1, -1)}
            </p>
          );
        }

        // Cross-Case Alert line
        if (/^\*\*Cross-Case/i.test(line) || /^Cross-Case Alert/i.test(line)) {
          return (
            <div
              key={idx}
              className="mt-2 flex items-start gap-2 rounded-md border border-[var(--accent)]/30 border-l-[3px] border-l-[var(--accent)] bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              <Link2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <div>{renderInlineTokens(line, citations, onSelectCitation)}</div>
            </div>
          );
        }

        // Standalone bold heading (**...**)
        if (line.startsWith("**") && line.endsWith("**") && line.indexOf("**", 2) === line.length - 2) {
          const headingText = line.slice(2, -2).replace(/:$/, "");
          const isPrimaryTitle = idx === 0;
          return isPrimaryTitle ? (
            <div
              key={idx}
              className="border-b border-[var(--border)] pb-2 text-[13.5px] font-bold tracking-[-0.01em] text-[var(--text-primary)]"
            >
              {headingText}
            </div>
          ) : (
            <div
              key={idx}
              className="pt-2 text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--accent)]"
            >
              {headingText}
            </div>
          );
        }

        // Numbered list item (1. ..., 2. ...)
        const numMatch = line.match(/^(\d+)\.\s+(.*)$/);
        if (numMatch) {
          return (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-md border border-[var(--border)] bg-[var(--surface-inset)] px-3 py-2 text-[12.5px] text-[var(--text-secondary)]"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-[var(--surface)] font-mono text-[10px] font-bold text-[var(--text-muted)]">
                {numMatch[1]}
              </span>
              <div className="min-w-0 flex-1 leading-snug">
                {renderInlineTokens(numMatch[2], citations, onSelectCitation)}
              </div>
            </div>
          );
        }

        // Bullet list item (• ... or - ...)
        const bulletMatch = line.match(/^[•\-]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-md border border-[var(--border)] bg-[var(--surface-inset)] px-3 py-2 text-[12.5px] text-[var(--text-secondary)]"
            >
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
              <div className="min-w-0 flex-1 leading-snug">
                {renderInlineTokens(bulletMatch[1], citations, onSelectCitation)}
              </div>
            </div>
          );
        }

        // Regular paragraph
        return (
          <p key={idx} className="break-words text-[var(--text-primary)]">
            {renderInlineTokens(line, citations, onSelectCitation)}
          </p>
        );
      })}
    </div>
  );
}

export default function InvestigationChatView({
  activeCase,
  messages,
  role,
  uiLang = "en",
  isSending,
  onSendMessage,
  onSelectCitation,
  onOpenDocDraft,
}: Props) {
  const [input, setInput] = useState("");
  const [showPrompts, setShowPrompts] = useState(false);
  const [showAllStarters, setShowAllStarters] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<"en-IN" | "ta-IN">(uiLang === "ta" ? "ta-IN" : "en-IN");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const feedEndRef = useRef<HTMLDivElement>(null);
  const visibleStarters = showAllStarters
    ? QUICK_PROMPTS
    : QUICK_PROMPTS.filter((p) => p.featured);
  const extraCount = QUICK_PROMPTS.length - QUICK_PROMPTS.filter((p) => p.featured).length;

  useEffect(() => {
    setVoiceLang(uiLang === "ta" ? "ta-IN" : "en-IN");
  }, [uiLang]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    setVoiceSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleVoiceInput = () => {
    setVoiceError(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;

    try {
      const rec = new Ctor();
      rec.lang = voiceLang;
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (event) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0]?.transcript || "";
        }
        if (transcript.trim()) {
          setInput(transcript.trim());
        }
      };
      rec.onerror = (event) => {
        setIsListening(false);
        if (event.error === "not-allowed") {
          setVoiceError("Microphone access was blocked. Allow microphone permission in your browser to speak questions.");
        } else if (event.error !== "no-speech" && event.error !== "aborted") {
          setVoiceError("Could not capture voice. Please try speaking again or type your question.");
        }
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceError("Voice input could not start on this browser.");
    }
  };

  useEffect(() => {
    if (messages.length === 0 && !isSending) return;
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isSending]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput("");
    await onSendMessage(trimmed);
  };

  return (
    <div className="k-panel flex h-full min-h-0 min-w-0 flex-col overflow-hidden">
      {/* Slim Workspace Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 sm:px-4">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="k-section-eyebrow">
            <Languages className="h-3.5 w-3.5 text-[var(--accent)]" />
            Ask AI Assistant
          </span>
          <span className="text-[var(--border-strong)]">·</span>
          <span lang="ta" className="font-ta text-[11px] text-[var(--text-muted)]">
            தமிழ் / English
          </span>
          <span className="hidden text-[var(--border-strong)] sm:inline">·</span>
          <span className="hidden text-[11px] text-[var(--text-muted)] sm:inline">
            Case: <span className="font-mono font-semibold text-[var(--text-primary)]">{activeCase.crimeNumber}</span>
          </span>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowPrompts((v) => !v)}
            >
              {showPrompts ? "Hide questions" : "Sample questions"}
            </Button>
          )}
          <span className="k-badge k-badge-ok" title="Every finding is checked against your uploaded case files">
            <ShieldCheck className="h-3 w-3" />
            Source-Verified
          </span>
        </div>
      </div>

      {/* Admin RBAC Notice */}
      {role === "ADMIN" && (
        <div className="border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 sm:px-4">
          <div className="k-callout k-callout-crit mx-auto max-w-4xl">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--crit)]" />
            <span>
              <strong>System Admin mode active:</strong> Only Investigating Officers can ask case questions.
              Switch to <strong>Officer</strong> in the top-right menu to query case records.
            </span>
          </div>
        </div>
      )}

      {/* Optional compact prompt drawer when conversation is active */}
      {messages.length > 0 && showPrompts && (
        <div className="border-b border-[var(--border)] bg-[var(--surface-inset)] px-3 py-2.5 sm:px-4">
          <div className="mx-auto flex max-w-4xl flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p.label}
                type="button"
                disabled={isSending}
                onClick={() => {
                  setShowPrompts(false);
                  onSendMessage(p.label);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
              >
                <span className={p.lang === "TA" ? "k-badge k-badge-accent !px-1.5 !py-0 !text-[9px]" : "k-badge k-badge-info !px-1.5 !py-0 !text-[9px]"}>
                  {p.lang}
                </span>
                <span
                  lang={p.lang === "TA" ? "ta" : "en"}
                  className={`max-w-[min(240px,70vw)] truncate ${p.lang === "TA" ? "font-ta" : ""}`}
                >
                  {p.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Centered Reading Canvas */}
      <div className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-[var(--surface-inset)] px-3 py-4 sm:px-6 sm:py-5">
        <div className="mx-auto min-w-0 max-w-4xl space-y-5">
          {messages.length === 0 ? (
            <div className="mx-auto flex w-full min-w-0 max-w-2xl flex-col items-center py-4 sm:py-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-center text-sm font-bold text-[var(--text-primary)]">
                Ask About {activeCase.crimeNumber}
              </h3>
              <p className="mt-1 w-full max-w-md px-1 text-center text-xs leading-relaxed text-[var(--text-secondary)]">
                Type a question in <strong className="text-[var(--text-primary)]">English</strong>,{" "}
                <strong lang="ta" className="font-ta text-[var(--text-primary)]">தமிழ்</strong>, or Tanglish — or pick a common question below.
                Every answer links to its exact proof line in the case files.
              </p>

              <div className="mt-5 grid w-full min-w-0 gap-2 sm:mt-6 sm:grid-cols-2">
                {visibleStarters.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    disabled={isSending}
                    onClick={() => onSendMessage(p.label)}
                    className="group flex min-h-11 w-full min-w-0 items-start justify-between gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-left shadow-[var(--shadow)] transition hover:border-[var(--accent)] disabled:opacity-50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={p.lang === "TA" ? "k-badge k-badge-accent !px-1.5 !py-0 !text-[9px]" : "k-badge k-badge-info !px-1.5 !py-0 !text-[9px]"}>
                          {p.lang}
                        </span>
                        <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                          {p.topic}
                        </span>
                      </div>
                      <div
                        lang={p.lang === "TA" ? "ta" : "en"}
                        className={`mt-1.5 break-words text-xs font-medium text-[var(--text-primary)] ${p.lang === "TA" ? "font-ta" : "leading-snug"}`}
                      >
                        {p.label}
                      </div>
                    </div>
                    <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition group-hover:text-[var(--accent)]" />
                  </button>
                ))}
              </div>
              <div className="mt-3">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowAllStarters((v) => !v)}
                >
                  {showAllStarters
                    ? "Show fewer questions"
                    : `Show ${extraCount} more questions (Crypto, ATM, Legal, Timeline)`}
                </Button>
              </div>
            </div>
          ) : (
            messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[92%] rounded-xl rounded-tr-sm border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3 py-2.5 shadow-[var(--shadow)] sm:max-w-[78%] sm:px-4">
                    <div className="mb-1 flex flex-wrap items-center justify-end gap-2 text-[10px] text-[var(--text-muted)]">
                      <span className="font-bold uppercase tracking-wider text-[var(--accent)]">
                        Investigating Officer
                      </span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{m.timestamp}</span>
                    </div>
                    <div
                      lang={m.language === "ta" ? "ta" : "en"}
                      className={`break-words text-[13px] font-medium text-[var(--text-primary)] ${
                        m.language === "ta" ? "font-ta" : ""
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                </div>
              ) : (
                <article
                  key={m.id}
                  className={`overflow-hidden rounded-xl border bg-[var(--surface)] shadow-[var(--shadow)] ${
                    m.isLegalAdvisory
                      ? "border-[var(--warn)]/40 border-l-[3px] border-l-[var(--warn)]"
                      : "border-[var(--border)]"
                  }`}
                >
                  {/* Brief Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-inset)]/60 px-3 py-2 sm:px-4">
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent)]">
                        <Sparkles className="h-3 w-3" />
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--text-primary)]">
                        AI Answer
                      </span>
                      {m.isLegalAdvisory && (
                        <span className="k-badge k-badge-warn">Legal Advisory</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                      <span>{m.timestamp}</span>
                      <span>·</span>
                      <span>{m.language.toUpperCase()}</span>
                    </div>
                  </div>

                  {/* Structured Body */}
                  <div className="min-w-0 px-3 py-3.5 sm:px-4">
                    <FormattedBrief
                      content={m.content}
                      citations={m.citations}
                      language={m.language}
                      onSelectCitation={onSelectCitation}
                    />

                    {m.suggestedDocType && (
                      <div className="mt-3.5">
                        <Button
                          variant="primary"
                          size="sm"
                          icon={<FileText className="h-3.5 w-3.5" />}
                          onClick={() => onOpenDocDraft(m.suggestedDocType!)}
                        >
                          Open Draft Generator · <span lang="ta" className="font-ta">ஆவண வரைவு</span>
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Verified Sources Footer */}
                  {m.citations.length > 0 && (
                    <div
                      className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-inset)]/50 px-3 py-2.5 sm:px-4"
                      title={`Engine: ${m.modelVersion}`}
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="mr-1 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          <BookOpen className="h-3 w-3 text-[var(--info)]" />
                          Proof (click to view)
                        </span>
                        {m.citations.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => onSelectCitation(c)}
                            className={`inline-flex max-w-full items-center gap-1 break-all rounded border px-2 py-1 font-mono text-[10.5px] font-medium transition hover:opacity-85 ${
                              c.isCrossCase
                                ? "border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]"
                                : "border-[var(--info)]/35 bg-[var(--info-soft)] text-[var(--info)]"
                            }`}
                          >
                            {c.isCrossCase ? `${c.crimeNumber} · ` : ""}
                            {c.fileName} (Row {c.rowNumber})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              )
            )
          )}
          <div ref={feedEndRef} />
        </div>
      </div>

      {/* Anchored Modern Composer with Optional Voice Input */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 sm:px-4 sm:py-3"
      >
        <div className="mx-auto max-w-4xl space-y-1.5">
          {isListening && (
            <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--crit)]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--crit)]" />
              <span>
                Listening ({voiceLang === "ta-IN" ? "தமிழ்" : "English"})… speak your question, then tap Ask.
              </span>
            </div>
          )}
          {voiceError && (
            <div className="text-[11px] text-[var(--warn)]">{voiceError}</div>
          )}
          <div className="flex min-w-0 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-inset)] p-1.5 pl-3 transition-within focus-within:border-[var(--accent)]">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in English or தமிழ் (e.g., 'Where did the money go?', 'வங்கி பரிமாற்றங்களைக் காட்டு')..."
              className="min-w-0 flex-1 bg-transparent py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {voiceSupported && role === "IO" && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setVoiceLang((l) => (l === "en-IN" ? "ta-IN" : "en-IN"))}
                  title="Switch voice dictation language (English / Tamil)"
                  aria-label="Switch voice language"
                  className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-1 text-[10px] font-bold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {voiceLang === "ta-IN" ? "த" : "EN"}
                </button>
                <Button
                  type="button"
                  size="sm"
                  variant={isListening ? "danger" : "outline"}
                  onClick={toggleVoiceInput}
                  title={isListening ? "Stop voice input" : `Speak question (${voiceLang === "ta-IN" ? "Tamil" : "English"})`}
                  aria-label={isListening ? "Stop voice input" : "Speak question"}
                  icon={isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                >
                  <span className="hidden sm:inline">{isListening ? "Stop" : "Speak"}</span>
                </Button>
              </div>
            )}
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSending || !input.trim()}
              loading={isSending}
              icon={<Send className="h-3.5 w-3.5" />}
            >
              {isSending ? "Analyzing..." : "Ask"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
