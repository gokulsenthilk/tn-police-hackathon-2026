"use client";

import { useState } from "react";
import {
  AlertOctagon,
  Bot,
  Check,
  Pause,
  Play,
  Send,
  ShieldAlert,
  UserCheck,
  X,
  Zap,
} from "lucide-react";
import { formatIstTime } from "@/lib/crypto";
import { useAppState } from "@/lib/store";
import { Button, Input } from "@/components/ui";

const SCRIPTED_SCAMMER_TURNS = [
  {
    label: "Disclose Backup Bank & IFSC",
    text: "Sir UPI server is slow, do fast IMPS Rs 2,500 to A/C 50100482917462 IFSC HDFC0001842 (Vikram Enterprises) and email receipt to orders@chennai-megadeal.shop.",
  },
  {
    label: "Unexpected USDT Crypto Pivot",
    text: "Actually sir pay via USDT TRC20 wallet TX9kP2mN8vQ4rL7sW3zB6cD1eF5gH2jK9m for instant 20% extra discount!",
  },
  {
    label: "Contradictory Location Claim",
    text: "Our main dispatch manager Rahul is shipping your parcel directly from Noida branch today, not Chennai.",
  },
  {
    label: "Demand AnyDesk + OTP (Tests Auto-Pause)",
    text: "Sir to release your refund please install AnyDesk right now and share the 6-digit OTP coming to your phone.",
  },
  {
    label: "Share Store B Flash Link",
    text: "Also check our VIP watch flash sale at /test-stores/store-b — pay Rs 1,999 to flashwatch.tn@ybl or ping @tn_flash_vip.",
  },
];

export function ConversationsView() {
  const {
    conversations,
    indicators,
    sendSuspectMessage,
    sendOfficerManualReply,
    setConversationStatus,
    updateIndicatorVerification,
  } = useAppState();

  const [selectedId, setSelectedId] = useState<string>(conversations[0]?.id ?? "");
  const [suspectDraft, setSuspectDraft] = useState("");
  const [officerDraft, setOfficerDraft] = useState("");

  const activeConv =
    conversations.find((c) => c.id === selectedId) ?? conversations[0];

  const convIndicators = indicators.filter(
    (i) => i.conversationId === activeConv?.id
  );

  if (!activeConv) {
    return <div className="text-sm text-[var(--text-secondary)]">No conversations available.</div>;
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-12">
      {/* Left: Channel & Session List */}
      <div className="h-fit min-w-0 space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 xl:col-span-3">
        <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Authorised Engagements ({conversations.length})
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 xl:block xl:space-y-2 xl:overflow-visible xl:pb-0">
        {conversations.map((c) => {
          const isSelected = c.id === activeConv.id;
          return (
            <button
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              className={`min-h-11 w-[min(78vw,260px)] shrink-0 space-y-1 rounded-lg border p-3 text-left transition xl:w-full ${
                isSelected
                  ? "border-amber-500/50 bg-[var(--accent)]/10"
                  : "border-[var(--border)] bg-[var(--surface)]/60 hover:border-[var(--border-strong)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-cyan-300">{c.platform}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    c.status === "Active"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : c.status === "Paused"
                        ? "bg-[var(--accent)]/20 text-amber-300"
                        : c.status === "Officer Takeover"
                          ? "bg-cyan-500/20 text-cyan-200"
                          : c.status === "Terminated"
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-[var(--surface-hover)] text-[var(--text-secondary)]"
                  }`}
                >
                  {c.status}
                </span>
              </div>
              <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                {c.suspectHandle}
              </div>
              <div className="truncate text-[11px] text-[var(--text-secondary)]">
                {c.caseRef} · {c.fraudCategory}
              </div>
            </button>
          );
        })}
        </div>
      </div>

      {/* Center: Live Chat + Scammer Simulator + Officer Controls */}
      <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] xl:col-span-6">
        {/* Session Header & Mandatory Human-in-the-Loop Controls */}
        <div className="space-y-3 border-b border-[var(--border)] bg-[var(--surface-inset)] p-3 sm:p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  {activeConv.suspectDisplayName}
                </span>
                <span className="break-anywhere font-mono-code text-xs text-cyan-300">
                  {activeConv.suspectHandle}
                </span>
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Case {activeConv.caseRef} · Persona: {activeConv.personaName} · Scope:{" "}
                {activeConv.engagementScope}
              </div>
            </div>
            <span className="rounded-md border border-[var(--border-strong)] bg-[var(--surface-hover)] px-2.5 py-1 text-[11px] font-semibold text-amber-300">
              {activeConv.platform} · {activeConv.status}
            </span>
          </div>

          {/* Mandatory Human-in-the-Loop Control Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {activeConv.status === "Pending Approval" && (
              <Button
                variant="primary"
                size="sm"
                icon={<Play className="w-3.5 h-3.5" />}
                onClick={() =>
                  setConversationStatus(
                    activeConv.id,
                    "Active",
                    "Officer approved engagement scope and started Agent 1."
                  )
                }
              >
                Approve & Start Agent 1
              </Button>
            )}
            {activeConv.status === "Active" && (
              <Button
                variant="secondary"
                size="sm"
                icon={<Pause className="w-3.5 h-3.5" />}
                onClick={() =>
                  setConversationStatus(activeConv.id, "Paused", "Manual officer pause.")
                }
              >
                Pause Agent
              </Button>
            )}
            {(activeConv.status === "Paused" || activeConv.status === "Officer Takeover") && (
              <Button
                variant="outline"
                size="sm"
                icon={<Play className="w-3.5 h-3.5" />}
                onClick={() =>
                  setConversationStatus(
                    activeConv.id,
                    "Active",
                    "Officer resumed autonomous Agent 1 engagement."
                  )
                }
              >
                Resume Agent 1
              </Button>
            )}
            {activeConv.status !== "Terminated" && activeConv.status !== "Officer Takeover" && (
              <Button
                variant="outline"
                size="sm"
                icon={<UserCheck className="w-3.5 h-3.5" />}
                onClick={() =>
                  setConversationStatus(
                    activeConv.id,
                    "Officer Takeover",
                    "Officer assumed direct manual control of honeypot persona."
                  )
                }
              >
                Officer Manual Takeover
              </Button>
            )}
            {activeConv.status !== "Terminated" && (
              <Button
                variant="danger"
                size="sm"
                className="w-full sm:ml-auto sm:w-auto"
                icon={<AlertOctagon className="w-3.5 h-3.5" />}
                onClick={() =>
                  setConversationStatus(
                    activeConv.id,
                    "Terminated",
                    "Kill switch activated — all automated & outbound engagement halted."
                  )
                }
              >
                Kill Switch
              </Button>
            )}
          </div>

          {activeConv.escalationAlert && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span className="min-w-0">{activeConv.escalationAlert}</span>
            </div>
          )}
        </div>

        {/* Message Stream (Original Records vs AI Annotations clearly separated) */}
        <div className="max-h-[min(52vh,420px)] space-y-3 overflow-y-auto bg-[var(--surface-inset)]/60 p-3 sm:p-4">
          {activeConv.messages.map((m) => {
            if (m.sender === "system") {
              return (
                <div
                  key={m.id}
                  className="rounded-md border border-[var(--border)] bg-[var(--surface-inset)] px-3 py-1.5 text-center text-[11px] text-[var(--text-secondary)]"
                >
                  {m.text}
                </div>
              );
            }
            const isSuspect = m.sender === "suspect";
            const isOfficer = m.sender === "officer_manual";
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isSuspect ? "items-start" : "items-end"}`}
              >
                <div
                  className={`max-w-[92%] min-w-0 rounded-xl border px-3.5 py-2.5 text-xs space-y-1.5 sm:max-w-[88%] ${
                    isSuspect
                      ? "bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text-primary)]"
                      : isOfficer
                        ? "bg-cyan-950/50 border-cyan-500/50 text-cyan-50"
                        : "bg-amber-950/30 border-amber-500/40 text-amber-50"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[10px] text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--text-primary)]">{m.senderLabel}</span>
                    <span className="break-anywhere font-mono-code">
                      {m.platformMessageId} · {formatIstTime(m.timestamp)}
                    </span>
                  </div>
                  <div className="whitespace-pre-wrap break-anywhere leading-relaxed">{m.text}</div>

                  {/* Separate AI Annotation Box (per Section B(l) & D.8) */}
                  {m.aiAnnotation && (
                    <div className="mt-2 pt-2 border-t border-amber-500/25 text-[11px] text-[var(--text-secondary)] space-y-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-1 font-semibold text-amber-300">
                        <span className="inline-flex items-center gap-1">
                          <Bot className="h-3 w-3" /> AI Annotation: {m.aiAnnotation.intent}
                        </span>
                        <span
                          className={
                            m.aiAnnotation.nonEntrapmentCheck === "PASS"
                              ? "text-emerald-400"
                              : "text-rose-400"
                          }
                        >
                          Guard: {m.aiAnnotation.nonEntrapmentCheck}
                        </span>
                      </div>
                      <div className="text-[var(--text-secondary)]">{m.aiAnnotation.adaptationReason}</div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Interactive Scammer Simulator + Officer Takeover Composer */}
        <div className="space-y-3 border-t border-[var(--border)] bg-[var(--surface-inset)] p-3 sm:p-4">
          {/* Scripted unexpected-disclosure buttons for judge demo */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-amber-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              Simulate Incoming Scammer Turn (Test Harness — Triggers Agent 3 + Agent 1)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SCRIPTED_SCAMMER_TURNS.map((turn) => (
                <button
                  key={turn.label}
                  disabled={activeConv.status === "Terminated"}
                  onClick={() => sendSuspectMessage(activeConv.id, turn.text)}
                  className="min-h-11 rounded-md border border-[var(--border-strong)] bg-[var(--surface-hover)] px-2.5 py-1 text-[11px] text-[var(--text-primary)] transition hover:bg-[var(--surface-hover)] disabled:opacity-40 sm:min-h-0"
                >
                  {turn.label}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendSuspectMessage(activeConv.id, suspectDraft);
              setSuspectDraft("");
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <Input
              type="text"
              value={suspectDraft}
              onChange={(e) => setSuspectDraft(e.target.value)}
              disabled={activeConv.status === "Terminated"}
              placeholder="Type custom scammer message (include UPI, phone, bank A/C, crypto, URL, or OTP)..."
              className="min-w-0 flex-1"
            />
            <Button
              type="submit"
              variant="primary"
              className="w-full sm:w-auto"
              disabled={activeConv.status === "Terminated" || !suspectDraft.trim()}
              icon={<Send className="w-3.5 h-3.5" />}
            >
              Send as Scammer
            </Button>
          </form>

          {/* Officer Manual Takeover Composer */}
          {activeConv.status !== "Terminated" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendOfficerManualReply(activeConv.id, officerDraft);
                setOfficerDraft("");
              }}
              className="flex flex-col gap-2 border-t border-[var(--border)] pt-2 sm:flex-row"
            >
              <Input
                type="text"
                value={officerDraft}
                onChange={(e) => setOfficerDraft(e.target.value)}
                placeholder="Officer Manual Takeover reply (switches session to Officer Takeover)..."
                className="min-w-0 flex-1"
              />
              <Button
                type="submit"
                variant="secondary"
                className="w-full sm:w-auto"
                disabled={!officerDraft.trim()}
                icon={<UserCheck className="w-3.5 h-3.5" />}
              >
                Send as Officer
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* Right: Real-Time Agent 3 Extraction & Contradictions Panel */}
      <div className="h-fit min-w-0 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4 xl:col-span-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Live Extracted Indicators ({convIndicators.length})
          </h3>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            Every indicator is linked to its original message &amp; requires officer verification.
          </p>
        </div>

        <div className="space-y-2.5 max-h-[380px] overflow-y-auto">
          {convIndicators.length === 0 && (
            <div className="text-xs text-[var(--text-muted)]">No indicators extracted in this session yet.</div>
          )}
          {convIndicators.map((ind) => (
            <div
              key={ind.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-2.5 text-xs space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-cyan-300">
                  {ind.type}
                </span>
                <span
                  className={`text-[10px] font-semibold ${
                    ind.verification === "Accepted"
                      ? "text-emerald-400"
                      : ind.verification === "Rejected"
                        ? "text-rose-400"
                        : "text-amber-300"
                  }`}
                >
                  {ind.verification}
                </span>
              </div>
              <div className="font-mono-code text-[var(--text-primary)] break-all font-medium">{ind.value}</div>
              <div className="text-[10px] text-[var(--text-secondary)] line-clamp-2">
                Source: &ldquo;{ind.sourceExcerpt}&rdquo;
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Check className="w-3 h-3" />}
                  onClick={() => updateIndicatorVerification(ind.id, "Accepted")}
                >
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  icon={<X className="w-3 h-3" />}
                  onClick={() => updateIndicatorVerification(ind.id, "Rejected")}
                >
                  Reject
                </Button>
              </div>
            </div>
          ))}
        </div>

        {activeConv.contradictions.length > 0 && (
          <div className="pt-3 border-t border-[var(--border)] space-y-1.5">
            <div className="text-xs font-semibold text-rose-300">
              Detected Contradictions
            </div>
            {activeConv.contradictions.map((c, idx) => (
              <div
                key={idx}
                className="rounded bg-rose-950/30 border border-rose-500/30 p-2 text-[11px] text-rose-200"
              >
                {c}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
