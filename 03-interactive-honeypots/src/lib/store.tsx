"use client";

import React, { createContext, useContext, useState } from "react";
import { fallbackHashHex, sha256Hex } from "./crypto";
import { runAdaptiveDomInspection } from "./ecommerce-agent";
import {
  classifyModusOperandi,
  computeCrossPlatformCorrelations,
  extractIndicatorsFromText,
} from "./extraction";
import { generatePersonaReply } from "./persona-agent";
import {
  buildInitialAuditLog,
  INITIAL_CASES,
  INITIAL_CONNECTORS,
  INITIAL_CONVERSATIONS,
  INITIAL_CORRELATIONS,
  INITIAL_ECOMMERCE_RUNS,
  INITIAL_INDICATORS,
  INITIAL_PROFILES,
} from "./seed-data";
import {
  AuditEntry,
  CaseRecord,
  ChatMessage,
  Conversation,
  CorrelationLink,
  EcommerceInspectionRun,
  ExtractedIndicator,
  FraudCategory,
  PlatformConnector,
  PlatformType,
  SuspectProfile,
  VerificationState,
} from "./types";

interface AppStateContextValue {
  connectors: PlatformConnector[];
  cases: CaseRecord[];
  conversations: Conversation[];
  indicators: ExtractedIndicator[];
  correlations: CorrelationLink[];
  profiles: SuspectProfile[];
  ecommerceRuns: EcommerceInspectionRun[];
  auditLog: AuditEntry[];
  activeOfficer: string;

  // Conversation actions
  sendSuspectMessage: (conversationId: string, text: string) => void;
  sendOfficerManualReply: (conversationId: string, text: string) => void;
  setConversationStatus: (
    conversationId: string,
    status: Conversation["status"],
    reason?: string
  ) => void;

  // E-Commerce Agent 2
  runEcommerceInspection: (storeId: "store-a" | "store-b") => Promise<EcommerceInspectionRun>;

  // Indicator & Correlation human-in-the-loop
  updateIndicatorVerification: (
    indicatorId: string,
    verification: VerificationState,
    officerNote?: string
  ) => void;
  updateCorrelationVerification: (
    correlationId: string,
    verification: VerificationState
  ) => void;
  updateProfileRemarks: (
    profileId: string,
    verificationStatus: VerificationState,
    remarks: string
  ) => void;

  // Case Creation
  createCaseAndConversation: (input: {
    caseRef: string;
    title: string;
    fraudCategory: FraudCategory;
    platform: PlatformType;
    leadIdentifier: string;
    websiteUrl?: string;
    background: string;
    engagementObjective: string;
    permittedScope: string;
  }) => string;

  // Evidence Export
  exportEvidencePackage: (
    profileId: string,
    format: "json" | "csv" | "html"
  ) => Promise<{ sha256: string; filename: string }>;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const activeOfficer = "Insp. R. Senthilkumar (CCW-Chennai)";

  const [connectors, setConnectors] = useState<PlatformConnector[]>(INITIAL_CONNECTORS);
  const [cases, setCases] = useState<CaseRecord[]>(INITIAL_CASES);
  const [conversations, setConversations] = useState<Conversation[]>(INITIAL_CONVERSATIONS);
  const [indicators, setIndicators] = useState<ExtractedIndicator[]>(INITIAL_INDICATORS);
  const [correlations, setCorrelations] = useState<CorrelationLink[]>(INITIAL_CORRELATIONS);
  const [profiles, setProfiles] = useState<SuspectProfile[]>(INITIAL_PROFILES);
  const [ecommerceRuns, setEcommerceRuns] = useState<EcommerceInspectionRun[]>(INITIAL_ECOMMERCE_RUNS);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(() => buildInitialAuditLog());

  const appendAudit = (entry: Omit<AuditEntry, "id" | "sequence" | "timestamp" | "prevHash" | "entryHash">) => {
    setAuditLog((prev) => {
      const last = prev[prev.length - 1];
      const prevHash = last ? last.entryHash : "0".repeat(64);
      const sequence = (last?.sequence ?? 0) + 1;
      const timestamp = new Date().toISOString();
      const entryHash = fallbackHashHex(
        JSON.stringify({ sequence, timestamp, ...entry, prevHash })
      );
      return [
        ...prev,
        {
          id: `audit-${sequence}-${Date.now()}`,
          sequence,
          timestamp,
          ...entry,
          prevHash,
          entryHash,
        },
      ];
    });
  };

  const integrateNewIndicators = (newInds: ExtractedIndicator[], latestText?: string) => {
    if (newInds.length === 0) return;

    setIndicators((prevInds) => {
      const merged = [...newInds, ...prevInds];
      setCorrelations((prevCorrs) => computeCrossPlatformCorrelations(merged, prevCorrs));
      return merged;
    });

    // Update matching Suspect Profile with new indicator IDs, TTP tags, locations
    const caseRef = newInds[0].caseRef;
    const mo = latestText ? classifyModusOperandi(latestText) : null;

    setProfiles((prevProfiles) =>
      prevProfiles.map((prof) => {
        if (!prof.caseRefs.includes(caseRef)) return prof;
        const newLocations = newInds
          .filter((i) => i.type === "location")
          .map((i) => i.value);
        const newAliases = newInds
          .filter((i) => i.type === "alias")
          .map((i) => i.value);

        return {
          ...prof,
          indicatorIds: Array.from(new Set([...prof.indicatorIds, ...newInds.map((i) => i.id)])),
          claimedLocations: Array.from(new Set([...prof.claimedLocations, ...newLocations])),
          knownAliases: Array.from(new Set([...prof.knownAliases, ...newAliases])),
          ttpTags: mo
            ? Array.from(new Set([...prof.ttpTags, ...mo.ttpTags]))
            : prof.ttpTags,
          confidenceScore: Math.min(99, prof.confidenceScore + Math.min(4, newInds.length)),
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const sendSuspectMessage = (conversationId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return;

    const now = new Date().toISOString();
    const suspectMsgId = `msg-susp-${Date.now()}`;
    const suspectMsg: ChatMessage = {
      id: suspectMsgId,
      conversationId,
      sender: "suspect",
      senderLabel: conv.suspectHandle,
      text: trimmed,
      timestamp: now,
      platformMessageId: `${conv.platform.toLowerCase().slice(0, 2)}_${Date.now()}`,
      deliveryStatus: "received",
    };

    // Agent 3: Extract indicators immediately from original suspect message
    const newlyExtracted = extractIndicatorsFromText({
      text: trimmed,
      caseRef: conv.caseRef,
      conversationId,
      sourceMessageId: suspectMsgId,
      sourcePlatform: conv.platform,
      sourceAccount: conv.suspectHandle,
    });

    integrateNewIndicators(newlyExtracted, trimmed);

    if (newlyExtracted.length > 0) {
      appendAudit({
        actor: "Agent 3 (Intelligence Extraction)",
        actorType: "AI_AGENT",
        action: "INDICATORS_EXTRACTED",
        target: conversationId,
        details: `Extracted ${newlyExtracted.length} indicator(s): ${newlyExtracted.map((i) => `${i.type}=${i.value}`).join(", ")}.`,
      });
    }

    // Increment connector counter
    setConnectors((prev) =>
      prev.map((c) =>
        c.platform === conv.platform
          ? { ...c, messagesProcessed: c.messagesProcessed + 1, lastHeartbeat: now }
          : c
      )
    );

    // Agent 1: Generate autonomous reply ONLY if conversation status is "Active"
    if (conv.status === "Active") {
      const updatedConvForAgent: Conversation = {
        ...conv,
        messages: [...conv.messages, suspectMsg],
      };
      const decision = generatePersonaReply({
        conversation: updatedConvForAgent,
        latestSuspectText: trimmed,
        newlyExtracted,
      });

      const replyMsg: ChatMessage = {
        id: `msg-agent-${Date.now() + 1}`,
        conversationId,
        sender: "agent_persona",
        senderLabel: `${conv.personaName.split(" (")[0]} (Agent 1)`,
        text: decision.replyText,
        timestamp: new Date(Date.now() + 450).toISOString(),
        platformMessageId: `${conv.platform.toLowerCase().slice(0, 2)}_out_${Date.now()}`,
        deliveryStatus: "delivered",
        aiAnnotation: {
          agentName: "Agent 1 — Persona & Conversation",
          intent: decision.intent,
          adaptationReason: decision.adaptationReason,
          nonEntrapmentCheck: decision.nonEntrapmentCheck,
          extractedCount: newlyExtracted.length,
        },
      };

      const nextStatus: Conversation["status"] =
        decision.nonEntrapmentCheck === "ESCALATED" ? "Paused" : "Active";

      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                status: nextStatus,
                lastActivityAt: replyMsg.timestamp,
                askedTopics: decision.newTopicAsked
                  ? Array.from(new Set([...c.askedTopics, decision.newTopicAsked]))
                  : c.askedTopics,
                contradictions: decision.detectedContradiction
                  ? Array.from(new Set([...c.contradictions, decision.detectedContradiction]))
                  : c.contradictions,
                escalationAlert: decision.escalationReason ?? c.escalationAlert,
                messages: [...c.messages, suspectMsg, replyMsg],
              }
            : c
        )
      );

      appendAudit({
        actor: "Agent 1 (Persona & Conversation)",
        actorType: "AI_AGENT",
        action:
          decision.nonEntrapmentCheck === "ESCALATED"
            ? "AUTO_PAUSED_SAFETY_GUARD"
            : "AUTONOMOUS_REPLY_SENT",
        target: conversationId,
        details: `${decision.intent} — ${decision.adaptationReason}`,
      });
    } else {
      // Conversation is Paused, Officer Takeover, Pending Approval, or Terminated -> log inbound only, no AI reply
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                lastActivityAt: now,
                messages: [...c.messages, suspectMsg],
              }
            : c
        )
      );
    }
  };

  const sendOfficerManualReply = (conversationId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return;

    const now = new Date().toISOString();
    const manualMsg: ChatMessage = {
      id: `msg-off-${Date.now()}`,
      conversationId,
      sender: "officer_manual",
      senderLabel: `${activeOfficer} (Manual Takeover)`,
      text: trimmed,
      timestamp: now,
      platformMessageId: `off_${Date.now()}`,
      deliveryStatus: "delivered",
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              status: "Officer Takeover",
              lastActivityAt: now,
              messages: [...c.messages, manualMsg],
            }
          : c
      )
    );

    appendAudit({
      actor: activeOfficer,
      actorType: "OFFICER",
      action: "OFFICER_MANUAL_MESSAGE",
      target: conversationId,
      details: `Manual takeover message sent on ${conv.platform} to ${conv.suspectHandle}.`,
    });
  };

  const setConversationStatus = (
    conversationId: string,
    status: Conversation["status"],
    reason?: string
  ) => {
    const now = new Date().toISOString();
    const sysMsg: ChatMessage = {
      id: `msg-sys-${Date.now()}`,
      conversationId,
      sender: "system",
      senderLabel: "System Control",
      text: `Conversation status changed to [${status}] by ${activeOfficer}${reason ? `: ${reason}` : ""}.`,
      timestamp: now,
      platformMessageId: `sys_${Date.now()}`,
      deliveryStatus: "logged",
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              status,
              escalationAlert: status === "Active" ? undefined : c.escalationAlert,
              lastActivityAt: now,
              messages: [...c.messages, sysMsg],
            }
          : c
      )
    );

    appendAudit({
      actor: activeOfficer,
      actorType: "OFFICER",
      action: `CONVERSATION_${status.toUpperCase().replace(/s+/g, "_")}`,
      target: conversationId,
      details: reason ?? `Officer changed session state to ${status}.`,
    });
  };

  const runEcommerceInspection = async (
    storeId: "store-a" | "store-b"
  ): Promise<EcommerceInspectionRun> => {
    let run: EcommerceInspectionRun;
    if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "true") {
      const storePath = `/test-stores/${storeId}`;
      const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      const fallbackSnapshots: Record<"store-a" | "store-b", string> = {
        "store-a": `
          <h1>Chennai Electronics Mega Deal</h1>
          <div>Step 1 Catalog -> Step 2 Cart -> Step 3 UPI/Bank Checkout</div>
          <p>Warehouse: T. Nagar, Chennai. Clearance iPhone 16 Pro Rs 24,999. Pay Rs 2,500 advance to UPI megadeal.chennai@okaxis or IMPS A/C 50100482917462 IFSC HDFC0001842 (Vikram Enterprises).</p>
          <a href="upi://pay?pa=megadeal.chennai@okaxis&pn=Vikram%20Enterprises&am=2500&cu=INR">Scan & Pay QR</a>
          <form>Seller Enquiry Form — support email orders@chennai-megadeal.shop — phone +91-9840112233 — Telegram @chennai_megadeal_desk</form>
        `,
        "store-b": `
          <h1>TN Flash Luxury Watches</h1>
          <div>Countdown: Flash Deal Expires in 08:42 — Only 2 Left!</div>
          <div data-upi="upi://pay?pa=flashwatch.tn@ybl&pn=TN%20Flash%20Watches&am=1999&cu=INR">QR Modal Checkout: flashwatch.tn@ybl or backup UPI megadeal.chennai@okaxis</div>
          <a href="https://wa.me/919840112233">WhatsApp Order Desk +91-9840112233</a>
          <a href="https://t.me/tn_flash_vip">Telegram VIP @tn_flash_vip</a>
          <p>Claimed showroom: Coimbatore. Contact: vip@tn-flashwatches.store</p>
        `,
      };
      let htmlContent = "";
      try {
        const res = await fetch(`${basePath}${storePath}/`);
        if (res.ok) htmlContent = await res.text();
      } catch {
        // Use embedded snapshot below
      }
      if (!htmlContent || htmlContent.length < 100) {
        htmlContent = fallbackSnapshots[storeId];
      }
      run = runAdaptiveDomInspection({
        storeId,
        storeUrl: `${basePath}${storePath}`,
        htmlContent,
        caseRef: "TN-CCW-2026-0412",
      });
    } else {
      const response = await fetch(`/api/ecommerce/inspect?store=${storeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeId, caseRef: "TN-CCW-2026-0412" }),
      });
      if (!response.ok) {
        throw new Error(`Inspection API failed with status ${response.status}`);
      }
      run = await response.json();
    }

    setEcommerceRuns((prev) => [run, ...prev.filter((r) => r.storeId !== storeId)]);
    integrateNewIndicators(run.extractedIndicators);

    setConnectors((prev) =>
      prev.map((c) =>
        c.platform === "E-Commerce"
          ? { ...c, messagesProcessed: c.messagesProcessed + 1, lastHeartbeat: new Date().toISOString() }
          : c
      )
    );

    appendAudit({
      actor: "Agent 2 (Adaptive E-Commerce)",
      actorType: "AI_AGENT",
      action: "ECOMMERCE_STORE_INSPECTED",
      target: run.storeUrl,
      details: `Passively inspected ${run.storeName} (${run.layoutType}). Extracted ${run.extractedIndicators.length} indicators. Snapshot SHA: ${run.pageSnapshotHash.slice(0, 16)}...`,
    });

    return run;
  };

  const updateIndicatorVerification = (
    indicatorId: string,
    verification: VerificationState,
    officerNote?: string
  ) => {
    setIndicators((prev) =>
      prev.map((i) =>
        i.id === indicatorId ? { ...i, verification, officerNote: officerNote ?? i.officerNote } : i
      )
    );
    appendAudit({
      actor: activeOfficer,
      actorType: "OFFICER",
      action: `INDICATOR_${verification.toUpperCase()}`,
      target: indicatorId,
      details: officerNote || `Marked extracted indicator as ${verification}.`,
    });
  };

  const updateCorrelationVerification = (
    correlationId: string,
    verification: VerificationState
  ) => {
    const now = new Date().toISOString();
    setCorrelations((prev) =>
      prev.map((c) =>
        c.id === correlationId
          ? { ...c, verification, reviewedBy: activeOfficer, reviewedAt: now }
          : c
      )
    );
    appendAudit({
      actor: activeOfficer,
      actorType: "OFFICER",
      action: `CORRELATION_${verification.toUpperCase()}`,
      target: correlationId,
      details: `Investigator ${verification.toLowerCase()} suggested cross-platform association.`,
    });
  };

  const updateProfileRemarks = (
    profileId: string,
    verificationStatus: VerificationState,
    remarks: string
  ) => {
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === profileId
          ? { ...p, verificationStatus, officerRemarks: remarks, updatedAt: new Date().toISOString() }
          : p
      )
    );
    appendAudit({
      actor: activeOfficer,
      actorType: "OFFICER",
      action: "PROFILE_UPDATED",
      target: profileId,
      details: `Updated dossier verification to ${verificationStatus}.`,
    });
  };

  const createCaseAndConversation = (input: {
    caseRef: string;
    title: string;
    fraudCategory: FraudCategory;
    platform: PlatformType;
    leadIdentifier: string;
    websiteUrl?: string;
    background: string;
    engagementObjective: string;
    permittedScope: string;
  }): string => {
    const now = new Date().toISOString();
    const caseId = `case-${Date.now()}`;
    const newCase: CaseRecord = {
      id: caseId,
      caseRef: input.caseRef,
      title: input.title,
      fraudCategory: input.fraudCategory,
      leadIdentifier: input.leadIdentifier,
      platform: input.platform,
      websiteUrl: input.websiteUrl,
      background: input.background,
      engagementObjective: input.engagementObjective,
      permittedScope: input.permittedScope,
      approvedByOfficer: activeOfficer,
      approvedAt: now,
      status: "Open",
    };

    const convId = `conv-new-${Date.now()}`;
    const newConv: Conversation = {
      id: convId,
      caseRef: input.caseRef,
      platform: input.platform,
      suspectHandle: input.leadIdentifier,
      suspectDisplayName: input.title,
      personaName: "Karthikeyan N. (Test Persona #5)",
      personaBackstory: "Authorised TN-CCW test persona configured for investigator-approved scope.",
      status: "Pending Approval",
      fraudCategory: input.fraudCategory,
      engagementScope: input.permittedScope,
      approvedBy: activeOfficer,
      startedAt: now,
      lastActivityAt: now,
      askedTopics: [],
      contradictions: [],
      messages: [
        {
          id: `msg-init-${Date.now()}`,
          conversationId: convId,
          sender: "system",
          senderLabel: "System Control",
          text: `Case ${input.caseRef} created. Engagement awaits explicit investigator activation ("Approve & Start Agent 1") per Section D.4.`,
          timestamp: now,
          platformMessageId: `sys_init_${Date.now()}`,
          deliveryStatus: "logged",
        },
      ],
    };

    setCases((prev) => [newCase, ...prev]);
    setConversations((prev) => [newConv, ...prev]);

    appendAudit({
      actor: activeOfficer,
      actorType: "OFFICER",
      action: "CASE_CREATED",
      target: input.caseRef,
      details: `Created case "${input.title}" on ${input.platform} for lead ${input.leadIdentifier}.`,
    });

    return convId;
  };

  const exportEvidencePackage = async (
    profileId: string,
    format: "json" | "csv" | "html"
  ): Promise<{ sha256: string; filename: string }> => {
    const profile = profiles.find((p) => p.id === profileId) ?? profiles[0];
    const relatedIndicators = indicators.filter(
      (i) => profile.indicatorIds.includes(i.id) || profile.caseRefs.includes(i.caseRef)
    );
    const relatedConvs = conversations.filter((c) => profile.caseRefs.includes(c.caseRef));
    const relatedCorrs = correlations.filter((c) =>
      profile.platforms.some((pl) => pl.handle === c.sourceAccount || pl.handle === c.targetAccount)
    );

    const exportedAt = new Date().toISOString();
    const corePayload = {
      watermark: "DRAFT — INVESTIGATIVE INTELLIGENCE ONLY — NOT CONCLUSIVE IDENTIFICATION",
      exportedAt,
      exportedBy: activeOfficer,
      dossier: profile,
      indicators: relatedIndicators,
      correlations: relatedCorrs,
      conversations: relatedConvs.map((c) => ({
        id: c.id,
        caseRef: c.caseRef,
        platform: c.platform,
        suspectHandle: c.suspectHandle,
        status: c.status,
        originalMessages: c.messages.map((m) => ({
          id: m.id,
          platformMessageId: m.platformMessageId,
          sender: m.sender,
          text: m.text,
          timestamp: m.timestamp,
        })),
        aiAnnotations: c.messages
          .filter((m) => m.aiAnnotation)
          .map((m) => ({ messageId: m.id, ...m.aiAnnotation })),
      })),
    };

    const canonicalString = JSON.stringify(corePayload, null, 2);
    const hash = await sha256Hex(canonicalString);

    let blobContent = "";
    let mimeType = "application/json";
    let filename = `${profile.dossierCode}_evidence.json`;

    if (format === "json") {
      blobContent = JSON.stringify({ sha256: hash, ...corePayload }, null, 2);
      mimeType = "application/json";
      filename = `${profile.dossierCode}_evidence.json`;
    } else if (format === "csv") {
      const escapeCsv = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const header = [
        "CaseRef",
        "Platform",
        "SourceAccount",
        "Type",
        "Value",
        "Confidence",
        "Verification",
        "ExtractedAt",
        "SourceExcerpt",
      ].join(",");
      const rows = relatedIndicators.map((ind) =>
        [
          ind.caseRef,
          ind.sourcePlatform,
          ind.sourceAccount,
          ind.type,
          ind.value,
          ind.confidence.toFixed(2),
          ind.verification,
          ind.extractedAt,
          ind.sourceExcerpt,
        ]
          .map(escapeCsv)
          .join(",")
      );
      blobContent = `# SHA-256: ${hash}
# WATERMARK: DRAFT INVESTIGATIVE INTELLIGENCE
${header}
${rows.join("\n")}
`;
      mimeType = "text/csv;charset=utf-8";
      filename = `${profile.dossierCode}_indicators.csv`;
    } else {
      blobContent = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>DRAFT Suspect Dossier — ${profile.dossierCode}</title>
<style>
  body { font-family: Arial, sans-serif; color: #111827; max-width: 900px; margin: 32px auto; padding: 24px; line-height: 1.5; position: relative; }
  .watermark { position: fixed; top: 38%; left: 10%; font-size: 72px; color: rgba(220, 38, 38, 0.10); transform: rotate(-28deg); font-weight: 900; pointer-events: none; z-index: 0; }
  .header { border-bottom: 3px solid #0f172a; padding-bottom: 12px; margin-bottom: 20px; }
  .badge { display: inline-block; background: #fef3c7; color: #92400e; border: 1px solid #f59e0b; padding: 3px 10px; font-size: 12px; font-weight: 700; border-radius: 4px; }
  h2 { color: #0f172a; border-left: 4px solid #b45309; padding-left: 10px; margin-top: 24px; font-size: 16px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
  th { background: #f1f5f9; }
  .hash { font-family: monospace; font-size: 11px; background: #f8fafc; padding: 8px; border: 1px solid #cbd5e1; word-break: break-all; }
</style>
</head>
<body>
  <div class="watermark">DRAFT · DECISION SUPPORT ONLY</div>
  <div class="header">
    <span class="badge">DRAFT — TAMIL NADU POLICE CYBER CRIME WING · INVESTIGATIVE INTELLIGENCE ONLY</span>
    <h1>Suspect Intelligence Dossier: ${profile.dossierCode}</h1>
    <p><strong>Primary Alias:</strong> ${profile.primaryAlias} | <strong>Cases:</strong> ${profile.caseRefs.join(", ")} | <strong>Verification:</strong> ${profile.verificationStatus}</p>
    <p><strong>Exported At:</strong> ${exportedAt} | <strong>Exported By:</strong> ${activeOfficer}</p>
  </div>
  <h2>1. Evidence Package SHA-256 Integrity Digest</h2>
  <div class="hash">${hash}</div>
  <h2>2. Platforms & Known Aliases</h2>
  <p><strong>Aliases:</strong> ${profile.knownAliases.join(", ")}</p>
  <p><strong>Platforms:</strong> ${profile.platforms.map((p) => `${p.platform} (${p.handle})`).join(" · ")}</p>
  <p><strong>Fraud Categories:</strong> ${profile.fraudCategories.join(", ")}</p>
  <h2>3. Extracted Investigative Indicators (${relatedIndicators.length})</h2>
  <table>
    <thead><tr><th>Type</th><th>Value</th><th>Platform</th><th>Account</th><th>Status</th><th>Source Excerpt</th></tr></thead>
    <tbody>
      ${relatedIndicators.map((i) => `<tr><td>${i.type}</td><td><code>${i.value}</code></td><td>${i.sourcePlatform}</td><td>${i.sourceAccount}</td><td>${i.verification}</td><td>${i.sourceExcerpt}</td></tr>`).join("")}
    </tbody>
  </table>
  <h2>4. Cross-Platform Correlations (${relatedCorrs.length})</h2>
  <ul>
    ${relatedCorrs.map((c) => `<li><strong>${c.sourcePlatform} (${c.sourceAccount}) ↔ ${c.targetPlatform} (${c.targetAccount})</strong> via <code>${c.sharedIndicatorValue}</code> [${c.verification}] — ${c.rationale}</li>`).join("")}
  </ul>
  <h2>5. Contradictions & Recommended Follow-Up</h2>
  <ul>${profile.contradictions.map((x) => `<li>${x}</li>`).join("")}</ul>
  <ul>${profile.recommendedFollowUp.map((x) => `<li>${x}</li>`).join("")}</ul>
  <p style="margin-top:24px;font-size:12px;color:#475569;">Note: AI-generated profiles and correlations are investigative leads only and do not constitute conclusive identification of any individual without statutory KYC/CDR verification.</p>
</body>
</html>`;
      mimeType = "text/html;charset=utf-8";
      filename = `${profile.dossierCode}_DRAFT_dossier.html`;
    }

    if (typeof window !== "undefined") {
      const blob = new Blob([blobContent], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    appendAudit({
      actor: activeOfficer,
      actorType: "OFFICER",
      action: `EVIDENCE_EXPORTED_${format.toUpperCase()}`,
      target: profile.dossierCode,
      details: `Exported ${filename} (SHA-256: ${hash.slice(0, 20)}...).`,
    });

    return { sha256: hash, filename };
  };

  return (
    <AppStateContext.Provider
      value={{
        connectors,
        cases,
        conversations,
        indicators,
        correlations,
        profiles,
        ecommerceRuns,
        auditLog,
        activeOfficer,
        sendSuspectMessage,
        sendOfficerManualReply,
        setConversationStatus,
        runEcommerceInspection,
        updateIndicatorVerification,
        updateCorrelationVerification,
        updateProfileRemarks,
        createCaseAndConversation,
        exportEvidencePackage,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider");
  return ctx;
}
