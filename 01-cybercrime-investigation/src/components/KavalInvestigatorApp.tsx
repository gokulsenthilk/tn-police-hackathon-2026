"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  FolderOpen,
  GitBranch,
  Link2,
  Lock,
  LogOut,
  Menu,
  MessageSquareText,
  Plus,
  Shield,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import {
  deriveInvestigativeSteps,
  findCrossCaseLinks,
} from "@/lib/analytics";
import { formatInr, formatIstTimestamp, sha256Hex } from "@/lib/crypto";
import { generateCaseDocument, validateMandatoryFields } from "@/lib/docGenerator";
import { detectRecordType, parseEvidenceContent } from "@/lib/parser";
import {
  createInitialCases,
  DEFAULT_OLLAMA_CONFIG,
  DEFAULT_TEMPLATES,
  DEMO_USERS,
  INITIAL_MEMORY_NOTES,
} from "@/lib/seedData";
import {
  AuditLogEntry,
  CaseMemoryNote,
  ChatMessage,
  Citation,
  DocTemplate,
  DocTemplateType,
  EvidenceFile,
  EvidenceRecordType,
  GeneratedDocument,
  InvestigationCase,
  InvestigativeStep,
  OllamaConfig,
  UserRole,
} from "@/lib/types";
import EvidenceIntakeView from "./EvidenceIntakeView";
import InvestigationChatView from "./InvestigationChatView";
import AnalyticsView from "./AnalyticsView";
import CoWorkDocsView from "./CoWorkDocsView";
import AuditGovernanceView from "./AuditGovernanceView";

type NavTab = "CHAT" | "EVIDENCE" | "ANALYTICS" | "COWORK" | "AUDIT";

interface AuthUser {
  username: string;
  displayName: string;
  badgeId: string;
  role: UserRole;
  station: string;
  district: string;
}

const WORKSTATION_ID = "TN-CCPS-WS-01 (127.0.0.1)";

export default function KavalInvestigatorApp() {
  // Auth & Lock State (FR-1.1 – FR-1.4)
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loginUsername, setLoginUsername] = useState("io.karthik");
  const [loginPassword, setLoginPassword] = useState("tnpolice@2026");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [inactivityMinutes, setInactivityMinutes] = useState(30);
  const lastActivityRef = useRef<number>(Date.now());

  // Core App State
  const [cases, setCases] = useState<InvestigationCase[]>(() => createInitialCases());
  const [activeCaseId, setActiveCaseId] = useState<string>("case-142");
  const [activeTab, setActiveTab] = useState<NavTab>("CHAT");
  const [istClock, setIstClock] = useState<string>("");
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Per-case isolated Chat History (FR-2.4, FR-11.1, FR-11.3)
  const [chatByCase, setChatByCase] = useState<Record<string, ChatMessage[]>>({});
  const [isSendingChat, setIsSendingChat] = useState(false);

  // CoWork State
  const [stepApprovals, setStepApprovals] = useState<
    Record<string, { approved: boolean; approvedBy?: string; approvedAt?: string }>
  >({});
  const [legalUnlockedByCase, setLegalUnlockedByCase] = useState<Record<string, boolean>>({});
  const [memoryNotes, setMemoryNotes] = useState<CaseMemoryNote[]>(INITIAL_MEMORY_NOTES);
  const [generatedDocs, setGeneratedDocs] = useState<GeneratedDocument[]>([]);
  const [templates, setTemplates] = useState<DocTemplate[]>(DEFAULT_TEMPLATES);
  const [initialDocType, setInitialDocType] = useState<DocTemplateType>("INVESTIGATION_REPORT");

  // Governance & Audit State (FR-13 & FR-15)
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [chainValid, setChainValid] = useState(true);
  const [ollamaConfig, setOllamaConfig] = useState<OllamaConfig>(DEFAULT_OLLAMA_CONFIG);

  // Inspector Drawer & New Case Modal
  const [inspectedCitation, setInspectedCitation] = useState<Citation | null>(null);
  const [inspectedFile, setInspectedFile] = useState<EvidenceFile | null>(null);
  const [showNewCaseModal, setShowNewCaseModal] = useState(false);
  const [newCaseForm, setNewCaseForm] = useState({
    crimeNumber: "",
    title: "",
    incidentDate: "2026-12-22",
    station: "Central Cyber Crime PS, Chennai",
    district: "Chennai",
    complainantName: "",
    totalLossInr: "500000",
    assignedFolder: "D:\\CyberCrime\\Cases\\NewCase_2026\\Evidence",
    description: "",
  });

  // Live IST Clock
  useEffect(() => {
    const tick = () => setIstClock(formatIstTimestamp(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      setNavCollapsed(localStorage.getItem("kaval-nav-collapsed") === "1");
    } catch {
      /* ignore */
    }
  }, []);

  const toggleNavCollapsed = () => {
    setNavCollapsed((v) => {
      const next = !v;
      try {
        localStorage.setItem("kaval-nav-collapsed", next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  // Hydrate genuine SHA-256 hashes for all pre-loaded synthetic evidence files
  useEffect(() => {
    let mounted = true;
    (async () => {
      const updated = await Promise.all(
        cases.map(async (c) => ({
          ...c,
          files: await Promise.all(
            c.files.map(async (f) => ({
              ...f,
              sha256: await sha256Hex(f.rawContent),
            }))
          ),
        }))
      );
      if (mounted) setCases(updated);
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Append-only hash-chained audit logger (FR-13.1 & FR-13.2)
  const appendAudit = useCallback(
    async (params: {
      action: AuditLogEntry["action"];
      details: string;
      caseId?: string;
      sourceRef?: string;
      modelVersion?: string;
      overrideUser?: { username: string; role: UserRole };
    }) => {
      const actor = params.overrideUser || user || { username: "system", role: "IO" as UserRole };
      const timestamp = formatIstTimestamp(new Date());

      setAuditLog((prev) => {
        // placeholder synchronous sequence; immediately replaced with async hash below
        const seq = prev.length + 1;
        const prevHash = prev.length > 0 ? prev[prev.length - 1].entryHash : "GENESIS_0000000000";
        const payload = `${seq}|${timestamp}|${actor.username}|${actor.role}|${params.action}|${params.details}|${prevHash}`;
        const tempId = `aud-${Date.now()}-${seq}`;

        sha256Hex(payload).then((entryHash) => {
          setAuditLog((curr) =>
            curr.map((e) => (e.id === tempId ? { ...e, entryHash } : e))
          );
        });

        const entry: AuditLogEntry = {
          id: tempId,
          sequence: seq,
          timestamp,
          username: actor.username,
          role: actor.role,
          workstation: WORKSTATION_ID,
          action: params.action,
          caseId: params.caseId,
          sourceRef: params.sourceRef,
          modelVersion: params.modelVersion,
          details: params.details,
          prevHash,
          entryHash: "hashing...",
        };
        return [...prev, entry];
      });
    },
    [user]
  );

  // Verify audit chain whenever entries settle
  useEffect(() => {
    if (auditLog.length === 0) return;
    const allHashed = auditLog.every((e) => e.entryHash !== "hashing...");
    if (!allHashed) return;
    let ok = true;
    for (let i = 1; i < auditLog.length; i++) {
      if (auditLog[i].prevHash !== auditLog[i - 1].entryHash) {
        ok = false;
        break;
      }
    }
    setChainValid(ok);
  }, [auditLog]);

  // Inactivity lock monitor (FR-1.4)
  useEffect(() => {
    if (!user || isLocked) return;
    const reset = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener("mousemove", reset);
    window.addEventListener("keydown", reset);
    const interval = setInterval(() => {
      if (Date.now() - lastActivityRef.current > inactivityMinutes * 60 * 1000) {
        setIsLocked(true);
        appendAudit({
          action: "SCREEN_LOCK",
          details: `Application auto-locked after ${inactivityMinutes} min inactivity (FR-1.4).`,
        });
      }
    }, 15000);
    return () => {
      window.removeEventListener("mousemove", reset);
      window.removeEventListener("keydown", reset);
      clearInterval(interval);
    };
  }, [user, isLocked, inactivityMinutes, appendAudit]);

  const activeCase = useMemo(
    () => cases.find((c) => c.id === activeCaseId) || cases[0],
    [cases, activeCaseId]
  );

  const crossCaseMatches = useMemo(
    () => findCrossCaseLinks(cases, activeCase.id),
    [cases, activeCase.id]
  );

  const activeSteps: InvestigativeStep[] = useMemo(() => {
    const derived = deriveInvestigativeSteps(activeCase, crossCaseMatches);
    return derived.map((s) => {
      const ov = stepApprovals[s.id];
      return ov ? { ...s, ...ov } : s;
    });
  }, [activeCase, crossCaseMatches, stepApprovals]);

  // Handlers
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: loginUsername, password: loginPassword }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setLoginError(data.error || "Authentication failed.");
      return;
    }
    setUser(data.user);
    lastActivityRef.current = Date.now();
    await appendAudit({
      action: "LOGIN",
      details: `Authenticated as ${data.user.displayName} (${data.user.role}) on ${WORKSTATION_ID}.`,
      overrideUser: { username: data.user.username, role: data.user.role },
    });
  };

  const handleRoleSwitch = (targetRole: UserRole) => {
    const account = DEMO_USERS.find((u) => u.role === targetRole);
    if (!account) return;
    const nextUser: AuthUser = {
      username: account.username,
      displayName: account.displayName,
      badgeId: account.badgeId,
      role: account.role,
      station: account.station,
      district: account.district,
    };
    setUser(nextUser);
    appendAudit({
      action: "ROLE_SWITCH",
      details: `Switched active session to ${nextUser.displayName} (${nextUser.role}).`,
      overrideUser: { username: nextUser.username, role: nextUser.role },
    });
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setUnlockError(null);
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: user.username, password: unlockPassword }),
    });
    if (!res.ok) {
      setUnlockError("Incorrect password. Try tnpolice@2026 (IO) or admin@2026 (Admin).");
      return;
    }
    setIsLocked(false);
    setUnlockPassword("");
    lastActivityRef.current = Date.now();
  };

  const handleUploadFile = async (file: File) => {
    if (!user || user.role !== "IO") return;
    const rawContent = await file.text();
    const sha256 = await sha256Hex(rawContent);
    const detectedType = detectRecordType(file.name, rawContent);
    const ext = file.name.split(".").pop()?.toLowerCase() || "txt";

    const newFile: EvidenceFile = {
      id: `f-up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      caseId: activeCase.id,
      fileName: file.name,
      extension: ext,
      sizeBytes: file.size,
      sha256,
      detectedType,
      assignedType: detectedType,
      status: detectedType === "UNSUPPORTED" ? "UNSUPPORTED" : "READY",
      ingestedAt: formatIstTimestamp(new Date()),
      readOnlyPath: `${activeCase.assignedFolder}\\${file.name}`,
      rawContent,
      rowsRead: 0,
      rowsRejected: [],
      warnings: [],
    };

    setCases((prev) =>
      prev.map((c) =>
        c.id === activeCase.id ? { ...c, files: [...c.files, newFile] } : c
      )
    );

    appendAudit({
      action: "FOLDER_SCAN",
      caseId: activeCase.id,
      sourceRef: file.name,
      details: `Scanned & hashed ${file.name} (SHA-256: ${sha256.slice(0, 16)}…, type: ${detectedType}). Awaiting IO parse confirmation (FR-3.3).`,
    });
  };

  const handleChangeFileType = (fileId: string, newType: EvidenceRecordType) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === activeCase.id
          ? {
              ...c,
              files: c.files.map((f) =>
                f.id === fileId ? { ...f, assignedType: newType } : f
              ),
            }
          : c
      )
    );
  };

  const handleConfirmParse = (fileIds: string[]) => {
    if (!user || user.role !== "IO") return;
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== activeCase.id) return c;
        let nextCdr = [...c.parsed.cdr];
        let nextIpdr = [...c.parsed.ipdr];
        let nextCaf = [...c.parsed.caf];
        let nextBank = [...c.parsed.bank];
        let nextNotes = [...c.parsed.notes];

        const nextFiles = c.files.map((f) => {
          if (!fileIds.includes(f.id)) return f;
          // Remove old parsed rows for this file before re-parsing
          nextCdr = nextCdr.filter((r) => r.fileId !== f.id);
          nextIpdr = nextIpdr.filter((r) => r.fileId !== f.id);
          nextCaf = nextCaf.filter((r) => r.fileId !== f.id);
          nextBank = nextBank.filter((r) => r.fileId !== f.id);
          nextNotes = nextNotes.filter((r) => r.fileId !== f.id);

          const res = parseEvidenceContent({
            caseId: c.id,
            fileId: f.id,
            fileName: f.fileName,
            recordType: f.assignedType,
            rawContent: f.rawContent,
          });
          nextCdr.push(...res.cdr);
          nextIpdr.push(...res.ipdr);
          nextCaf.push(...res.caf);
          nextBank.push(...res.bank);
          nextNotes.push(...res.notes);

          appendAudit({
            action: "FILE_PARSE",
            caseId: c.id,
            sourceRef: f.fileName,
            details: `Parsed ${f.fileName} as ${f.assignedType}: ${res.rowsRead} rows read, ${res.rowsRejected.length} rejected.`,
          });

          return {
            ...f,
            status: "PARSED" as const,
            rowsRead: res.rowsRead,
            rowsRejected: res.rowsRejected,
            warnings: res.warnings,
          };
        });

        return {
          ...c,
          files: nextFiles,
          parsed: {
            cdr: nextCdr,
            ipdr: nextIpdr,
            caf: nextCaf,
            bank: nextBank,
            notes: nextNotes,
          },
        };
      })
    );
  };

  const handleRunOcr = (fileId: string) => {
    if (!user || user.role !== "IO") return;
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== activeCase.id) return c;
        const target = c.files.find((f) => f.id === fileId);
        if (!target) return c;
        const extracted = target.rawContent.replace("[SCANNED_IMAGE_PDF_NO_TEXT_LAYER]", "").trim();
        const confidence = 86;
        appendAudit({
          action: "OCR_RUN",
          caseId: c.id,
          sourceRef: target.fileName,
          details: `Executed local page-by-page OCR on ${target.fileName} (confidence ${confidence}%, stored separately as processed extract per FR-6.3).`,
        });
        return {
          ...c,
          files: c.files.map((f) =>
            f.id === fileId
              ? {
                  ...f,
                  status: "OCR_COMPLETE",
                  ocrConfidence: confidence,
                  ocrExtractedText: extracted,
                  rowsRead: 1,
                }
              : f
          ),
          parsed: {
            ...c.parsed,
            notes: [
              ...c.parsed.notes,
              {
                caseId: c.id,
                fileId: target.id,
                fileName: target.fileName,
                rowNumber: 1,
                text: extracted,
                isOcr: true,
                ocrConfidence: confidence,
              },
            ],
          },
        };
      })
    );
  };

  const handleSendChat = async (query: string) => {
    if (!user) return;
    const caseId = activeCase.id;
    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      caseId,
      role: "user",
      language: /[\u0B80-\u0BFF]/.test(query) ? "ta" : "en",
      content: query,
      citations: [],
      timestamp: formatIstTimestamp(new Date()),
      modelVersion: ollamaConfig.modelVersion,
    };

    const prevMsgs = chatByCase[caseId] || [];
    setChatByCase((prev) => ({ ...prev, [caseId]: [...prevMsgs, userMsg] }));
    setIsSendingChat(true);

    try {
      const res = await fetch("/api/investigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: user.role,
          query,
          activeCase,
          allCases: cases,
          previousMessages: prevMsgs,
          ollama: ollamaConfig,
        }),
      });
      const data = await res.json();

      if (res.status === 403) {
        appendAudit({
          action: "RBAC_DENIED",
          caseId,
          details: `Backend API blocked ${user.username} (${user.role}) from chat query per FR-1.3.`,
        });
        const errMsg: ChatMessage = {
          id: `msg-a-${Date.now()}`,
          caseId,
          role: "assistant",
          language: "en",
          content: `⛔ 403 Forbidden — ${data.error}`,
          citations: [],
          timestamp: formatIstTimestamp(new Date()),
          modelVersion: "RBAC-Guard",
        };
        setChatByCase((prev) => ({
          ...prev,
          [caseId]: [...(prev[caseId] || []), errMsg],
        }));
        return;
      }

      const result = data.result;
      if (result.triggerLegalPanel) {
        setLegalUnlockedByCase((prev) => ({ ...prev, [caseId]: true }));
        appendAudit({
          action: "LEGAL_REQUEST",
          caseId,
          details: "IO explicitly requested advisory Indian cyber-law provisions (FR-10.1).",
        });
      }

      const assistantMsg: ChatMessage = {
        id: `msg-a-${Date.now()}`,
        caseId,
        role: "assistant",
        language: result.language,
        content: result.content,
        citations: result.citations || [],
        timestamp: formatIstTimestamp(new Date()),
        modelVersion: result.modelVersion,
        isLegalAdvisory: result.isLegalAdvisory,
        suggestedDocType: result.suggestedDocType,
      };
      setChatByCase((prev) => ({
        ...prev,
        [caseId]: [...(prev[caseId] || []), assistantMsg],
      }));

      appendAudit({
        action: "CHAT_QUERY",
        caseId,
        modelVersion: result.modelVersion,
        details: `Query (${result.language.toUpperCase()}): "${query.slice(0, 70)}" · ${(result.citations || []).length} citation(s) verified.`,
      });
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleToggleStepApproval = (stepId: string) => {
    if (!user || user.role !== "IO") return;
    setStepApprovals((prev) => {
      const cur = prev[stepId]?.approved || false;
      const nextApproved = !cur;
      appendAudit({
        action: "STEP_APPROVE",
        caseId: activeCase.id,
        details: `${nextApproved ? "Approved" : "Unapproved"} investigative step ${stepId}.`,
      });
      return {
        ...prev,
        [stepId]: {
          approved: nextApproved,
          approvedBy: user.displayName,
          approvedAt: formatIstTimestamp(new Date()),
        },
      };
    });
  };

  const handleGenerateDoc = async (params: {
    type: DocTemplateType;
    recipientOrg: string;
    targetEntity: string;
    dateRange: string;
  }) => {
    if (!user || user.role !== "IO") {
      return { ok: false, error: "FR-1.3 RBAC: Only Investigating Officers can generate documents." };
    }
    const existingForType = generatedDocs.filter(
      (d) => d.caseId === activeCase.id && d.type === params.type
    );
    const input = {
      activeCase,
      allCases: cases,
      type: params.type,
      authorName: user.displayName,
      recipientOrg: params.recipientOrg,
      targetEntity: params.targetEntity,
      dateRange: params.dateRange,
      modelVersion: ollamaConfig.modelVersion,
      existingVersionsCount: existingForType.length,
    };
    const missing = validateMandatoryFields(input);
    if (missing.length > 0) {
      return {
        ok: false,
        error: `FR-12.3 Missing mandatory field(s): ${missing.join(", ")}. Fill all fields before generating.`,
      };
    }

    const doc = await generateCaseDocument(input);
    setGeneratedDocs((prev) => [doc, ...prev]);
    appendAudit({
      action: "DOC_GENERATE",
      caseId: activeCase.id,
      sourceRef: doc.outputPath,
      modelVersion: doc.modelVersion,
      details: `Generated DRAFT ${doc.title} (SHA-256: ${doc.sha256.slice(0, 16)}…).`,
    });
    return { ok: true };
  };

  const handleExportAudit = (format: "json" | "csv") => {
    if (!user || user.role !== "ADMIN") return;
    let payload = "";
    let mime = "application/json";
    if (format === "json") {
      payload = JSON.stringify(auditLog, null, 2);
    } else {
      mime = "text/csv";
      const header = "sequence,timestamp,username,role,workstation,action,caseId,details,prevHash,entryHash";
      const rows = auditLog.map((e) =>
        [
          e.sequence,
          `"${e.timestamp}"`,
          e.username,
          e.role,
          `"${e.workstation}"`,
          e.action,
          e.caseId || "",
          `"${e.details.replace(/"/g, '""')}"`,
          e.prevHash,
          e.entryHash,
        ].join(",")
      );
      payload = [header, ...rows].join("\n");
    }
    const blob = new Blob([payload], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kaval_audit_log_${Date.now()}.${format}`;
    a.click();
    URL.revokeObjectURL(url);

    appendAudit({
      action: "AUDIT_EXPORT",
      details: `Exported append-only audit log (${auditLog.length} entries) as ${format.toUpperCase()} (FR-13.3).`,
    });
  };

  const handleExportAnonymizedCase = () => {
    if (!user || user.role !== "ADMIN") return;
    const redact = (txt: string) =>
      txt
        .replace(/\+91[\s-]?\d{5}[\s-]?\d{5}/g, "[REDACTED_PHONE]")
        .replace(/\b\d{14,16}\b/g, "[REDACTED_IMEI]")
        .replace(/\b[A-Z]{3,5}-\d{8,16}\b/g, "[REDACTED_BANK_AC]")
        .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[REDACTED_IP]")
        .replace(/[\w.-]+@[\w.-]+/g, "[REDACTED_UPI]");

    const bundle = {
      exportedAt: formatIstTimestamp(new Date()),
      exportedBy: user.displayName,
      compliance: "FR-15.6 Anonymized Export for Model Evaluation",
      crimeNumber: "ANON-" + activeCase.id.toUpperCase(),
      district: activeCase.district,
      recordCounts: {
        cdr: activeCase.parsed.cdr.length,
        ipdr: activeCase.parsed.ipdr.length,
        caf: activeCase.parsed.caf.length,
        bank: activeCase.parsed.bank.length,
      },
      redactedSamples: activeCase.files
        .filter((f) => f.status === "PARSED")
        .map((f) => ({
          type: f.assignedType,
          rowsRead: f.rowsRead,
          redactedPreview: redact(f.rawContent.slice(0, 400)),
        })),
    };

    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `anonymized_${activeCase.id}_FR15_6.json`;
    a.click();
    URL.revokeObjectURL(url);

    appendAudit({
      action: "ANONYMIZED_EXPORT",
      caseId: activeCase.id,
      details: `Exported PII-redacted case bundle for ${activeCase.crimeNumber} per FR-15.6.`,
    });
  };

  const handleCreateCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || user.role !== "IO") return;
    const id = `case-${Date.now()}`;
    const created: InvestigationCase = {
      id,
      crimeNumber: newCaseForm.crimeNumber.trim() || `Cr. No. ${Math.floor(300 + Math.random() * 600)}/2026`,
      title: newCaseForm.title.trim() || "New Cybercrime Investigation",
      titleTa: "புதிய சைபர் குற்ற விசாரணை",
      incidentDate: newCaseForm.incidentDate,
      station: newCaseForm.station,
      district: newCaseForm.district,
      status: "ACTIVE",
      totalLossInr: Number(newCaseForm.totalLossInr) || 0,
      complainantName: newCaseForm.complainantName.trim() || "Complainant",
      description: newCaseForm.description.trim() || "Case created manually by IO.",
      assignedFolder: newCaseForm.assignedFolder.trim(),
      outputFolder: `${newCaseForm.assignedFolder.trim().replace(/\\Evidence$/i, "")}\\_KavalOutput`,
      lastActivity: formatIstTimestamp(new Date()),
      files: [],
      parsed: { cdr: [], ipdr: [], caf: [], bank: [], notes: [] },
    };
    setCases((prev) => [created, ...prev]);
    setActiveCaseId(id);
    setShowNewCaseModal(false);
    setActiveTab("EVIDENCE");
    appendAudit({
      action: "CASE_CREATE",
      caseId: id,
      sourceRef: created.assignedFolder,
      details: `Created case ${created.crimeNumber} linked manually to ${created.assignedFolder} (FR-2.1, FR-2.2).`,
    });
  };

  // ==================== LOGIN SCREEN (FR-1.1) ====================
  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--bg)]">
        <div className="demo-bar">
          <span className="font-semibold">OFFLINE DEMO · Synthetic Case Data · AI Output is Decision Support Only · Local Loopback 127.0.0.1:3001</span>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg border border-[var(--border)] bg-[var(--surface)] p-7 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]">
                <Shield className="h-6 w-6" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-[var(--accent)]">
                  Tamil Nadu Police · Cyber Crime Wing
                </div>
                <h1 className="text-xl font-bold text-[var(--text-primary)]">Kaval AI Investigator</h1>
              </div>
            </div>
            <p className="mt-3 text-xs text-[var(--text-secondary)]">
              Track 1: Offline Agentic AI Investigation Chat & CoWork System (FR-1.1 – FR-15.12).
              Sign in with your Investigating Officer or Administrator credentials.
            </p>

            <form onSubmit={handleLogin} className="mt-5 space-y-3.5">
              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)]">Username</label>
                <input
                  type="text"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--text-secondary)]">Password</label>
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              {loginError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {loginError}
                </div>
              )}
              <button
                type="submit"
                className="w-full rounded-lg bg-[var(--accent)] py-2.5 text-xs font-bold text-[var(--accent-fg)] transition hover:bg-[var(--accent-hover)]"
              >
                Authenticate & Launch Workstation
              </button>
            </form>

            <div className="mt-5 rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3 text-[11px] text-[var(--text-secondary)]">
              <div className="font-semibold text-[var(--text-secondary)]">Quick-Fill Demo Accounts:</div>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLoginUsername("io.karthik");
                    setLoginPassword("tnpolice@2026");
                  }}
                  className="flex-1 rounded border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2 py-1.5 text-left text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                >
                  <div className="font-semibold">IO Role</div>
                  <div className="font-mono text-[10px]">io.karthik</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginUsername("admin.meena");
                    setLoginPassword("admin@2026");
                  }}
                  className="flex-1 rounded border border-purple-500/40 bg-purple-500/10 px-2 py-1.5 text-left text-purple-300 hover:bg-purple-500/20"
                >
                  <div className="font-semibold">Admin Role</div>
                  <div className="font-mono text-[10px]">admin.meena</div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== APPLICATION LOCK SCREEN (FR-1.4) ====================
  if (isLocked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] p-4">
        <div className="absolute right-4 top-4"><ThemeToggle /></div>
        <div className="w-full max-w-sm rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 text-center shadow-[var(--shadow-lg)]">
          <Lock className="mx-auto h-10 w-10 text-[var(--accent)]" />
          <h2 className="mt-3 text-lg font-bold text-[var(--text-primary)]">Workstation Locked (FR-1.4)</h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Session for <strong>{user.displayName}</strong> is locked. Re-enter password to resume
            case access.
          </p>
          <form onSubmit={handleUnlock} className="mt-4 space-y-3">
            <input
              type="password"
              value={unlockPassword}
              onChange={(e) => setUnlockPassword(e.target.value)}
              placeholder="Enter password..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            {unlockError && <div className="text-xs text-rose-400">{unlockError}</div>}
            <button
              type="submit"
              className="w-full rounded-lg bg-[var(--accent)] py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              Unlock Session
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ==================== MAIN COMMAND CENTER ====================
  const inspectedSourceFile = inspectedCitation
    ? cases
        .find((c) => c.id === inspectedCitation.caseId)
        ?.files.find((f) => f.fileName === inspectedCitation.fileName) || null
    : inspectedFile;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text-primary)]">
      <div className="demo-bar sticky top-0 z-30">
        <div className="flex items-center gap-2 font-semibold">
          <button type="button" className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] lg:hidden" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation">
            <Menu className="h-4 w-4" />
          </button>
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--ok)]" />
          <span>OFFLINE DEMO · Synthetic Case Data · AI Output is Decision Support Only</span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] text-[var(--text-secondary)]">
          <span>{WORKSTATION_ID}</span>
          <span className="text-[var(--info)]">{istClock}</span>
        </div>
      </div>

      <div className="flex flex-1">
        {mobileNavOpen && <button aria-label="Close menu" className="fixed inset-0 z-40 bg-[var(--overlay)] lg:hidden" onClick={() => setMobileNavOpen(false)} />}
        <aside className={`sidebar ${navCollapsed ? "collapsed" : ""} ${mobileNavOpen ? "mobile-open" : ""} lg:sticky lg:top-[33px] lg:h-[calc(100vh-33px)]`}>
          <div className="sidebar-head flex items-center gap-2.5 border-b border-[var(--border)] px-3 py-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Shield className="h-4 w-4" />
            </div>
            <div className="brand-copy min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">
                TN Police · CCW
              </div>
              <div className="text-sm font-semibold leading-tight text-[var(--text-primary)]">Kaval Investigator</div>
            </div>
            <button type="button" className="hidden rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] lg:inline-flex" onClick={toggleNavCollapsed} aria-label={navCollapsed ? "Expand navigation" : "Collapse navigation"}>
              {navCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
            <button type="button" className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] lg:hidden" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation">
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="space-y-0.5 border-b border-[var(--border)] p-2">
            <p className="nav-group-label px-2 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">Workspace</p>
            {(
              [
                { id: "CHAT", label: "Investigation Chat", ta: "விசாரணை உரையாடல்", icon: MessageSquareText },
                { id: "EVIDENCE", label: "Evidence Intake & Hash", ta: "ஆதார கோப்பு சேகரிப்பு", icon: FolderOpen },
                { id: "ANALYTICS", label: "Graph, Timeline & Flow", ta: "தொடர்பு வரைபடம் & காலவரிசை", icon: GitBranch },
                { id: "COWORK", label: "CoWork, Legal & Drafts", ta: "நடவடிக்கை & ஆவண வரைவு", icon: Sparkles },
                { id: "AUDIT", label: "Audit Log & Governance", ta: "தணிக்கை பதிவு & நிர்வாகம்", icon: ShieldCheck },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tip={item.label}
                  onClick={() => { setActiveTab(item.id); setMobileNavOpen(false); }}
                  className={`nav-item ${active ? "active" : ""}`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <div className="nav-label min-w-0">
                    <div className="text-[13px] font-semibold">{item.label}</div>
                    <div className="text-[10px] text-[var(--text-muted)]">{item.ta}</div>
                  </div>
                </button>
              );
            })}
          </nav>

          <div className="case-copy flex-1 overflow-y-auto p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <Briefcase className="h-3.5 w-3.5" /> Cases ({cases.length})
              </span>
              {user.role === "IO" && (
                <button
                  type="button"
                  onClick={() => setShowNewCaseModal(true)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]"
                >
                  <Plus className="h-3 w-3" /> New
                </button>
              )}
            </div>
            <div className="space-y-1.5">
              {cases.map((c) => {
                const isAct = c.id === activeCase.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveCaseId(c.id);
                      appendAudit({
                        action: "CASE_ACCESS",
                        caseId: c.id,
                        details: `Opened case ${c.crimeNumber} (${c.title}).`,
                      });
                    }}
                    className={`w-full rounded-lg border p-2.5 text-left transition ${
                      isAct
                        ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                        : "border-[var(--border)] bg-[var(--surface-inset)] hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                        {c.crimeNumber}
                      </span>
                      <span className="rounded bg-[var(--surface)] px-1.5 py-0.5 text-[9px] text-[var(--text-secondary)]">
                        {c.district}
                      </span>
                    </div>
                    <div className="mt-1 line-clamp-2 text-xs font-medium text-[var(--text-primary)]">
                      {c.title}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
                      <span>Loss: {formatInr(c.totalLossInr)}</span>
                      <span>{c.files.length} files</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-auto space-y-2 border-t border-[var(--border)] p-3 text-[11px] text-[var(--text-secondary)]">
            <div className="footer-copy flex items-center justify-between gap-2">
              <span>Auto-lock</span>
              <select
                value={inactivityMinutes}
                onChange={(e) => setInactivityMinutes(Number(e.target.value))}
                className="rounded border border-[var(--border)] bg-[var(--surface-inset)] px-1.5 py-0.5 text-[10px] text-[var(--text-primary)]"
              >
                <option value={5}>5 min</option>
                <option value={15}>15 min</option>
                <option value={30}>30 min</option>
              </select>
            </div>
            <div className="flex items-center justify-between gap-2">
              <ThemeToggle compact={navCollapsed} />
              <span className="footer-copy rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px]">{user.role}</span>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex flex-1 flex-col overflow-hidden">
          {/* Top Header */}
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-5 py-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-[var(--text-primary)]">
                  {activeCase.crimeNumber} — {activeCase.title}
                </h1>
                <span className="rounded-full border border-[var(--info)] bg-[var(--info-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--info)]">
                  {activeCase.status}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                {activeCase.station} · Incident: {activeCase.incidentDate} · Complainant:{" "}
                {activeCase.complainantName} · Loss:{" "}
                <span className="font-semibold text-[var(--accent)]">
                  {formatInr(activeCase.totalLossInr)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Role Switcher (FR-1.2 & FR-1.3) */}
              <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleRoleSwitch("IO")}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    user.role === "IO"
                      ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  IO ({DEMO_USERS[0].username})
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleSwitch("ADMIN")}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    user.role === "ADMIN"
                      ? "bg-purple-500 text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  Admin ({DEMO_USERS[1].username})
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsLocked(true);
                  appendAudit({
                    action: "SCREEN_LOCK",
                    details: "Officer manually locked application screen (FR-1.4).",
                  });
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:border-[var(--accent)]"
                title="Lock Application Screen (FR-1.4)"
              >
                <Lock className="h-3.5 w-3.5" /> Lock
              </button>
              <button
                type="button"
                onClick={() => {
                  appendAudit({ action: "LOGOUT", details: `Logged out ${user.username}.` });
                  setUser(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:border-rose-400/60"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </header>

          {/* Cross-Case Intelligence Banner (FR-2.4) */}
          {crossCaseMatches.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--accent)]/30 bg-[var(--accent-soft)] px-5 py-2 text-xs text-[var(--accent)]">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span>
                  <strong>Cross-Case Intelligence (FR-2.4):</strong> {crossCaseMatches.length}{" "}
                  shared entity match(es) linked with other cases:{" "}
                  <span className="font-mono text-[var(--accent)]">
                    {crossCaseMatches
                      .map((m) => `${m.entityType}:${m.entityValue}`)
                      .slice(0, 4)
                      .join(" · ")}
                  </span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("ANALYTICS")}
                className="rounded border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]"
              >
                Inspect in Graph
              </button>
            </div>
          )}

          {/* Active View */}
          <div className="view-enter flex-1 overflow-y-auto p-5">
            {activeTab === "CHAT" && (
              <InvestigationChatView
                activeCase={activeCase}
                messages={chatByCase[activeCase.id] || []}
                role={user.role}
                isSending={isSendingChat}
                onSendMessage={handleSendChat}
                onSelectCitation={(cit) => {
                  setInspectedFile(null);
                  setInspectedCitation(cit);
                  appendAudit({
                    action: "CITATION_INSPECT",
                    caseId: cit.caseId,
                    sourceRef: `${cit.fileName}:Row ${cit.rowNumber}`,
                    details: `Inspected verified citation [${cit.fileName}, Row ${cit.rowNumber}].`,
                  });
                }}
                onOpenDocDraft={(docType) => {
                  setInitialDocType(docType);
                  setActiveTab("COWORK");
                }}
              />
            )}

            {activeTab === "EVIDENCE" && (
              <EvidenceIntakeView
                activeCase={activeCase}
                role={user.role}
                onUploadFile={handleUploadFile}
                onChangeFileType={handleChangeFileType}
                onConfirmParse={handleConfirmParse}
                onRunOcr={handleRunOcr}
                onInspectFile={(f) => {
                  setInspectedCitation(null);
                  setInspectedFile(f);
                }}
              />
            )}

            {activeTab === "ANALYTICS" && (
              <AnalyticsView
                activeCase={activeCase}
                crossCaseMatches={crossCaseMatches}
                onSelectCitation={(cit) => {
                  setInspectedFile(null);
                  setInspectedCitation(cit);
                }}
              />
            )}

            {activeTab === "COWORK" && (
              <CoWorkDocsView
                activeCase={activeCase}
                role={user.role}
                steps={activeSteps}
                memoryNotes={memoryNotes.filter((n) => n.caseId === activeCase.id)}
                generatedDocs={generatedDocs.filter((d) => d.caseId === activeCase.id)}
                templates={templates}
                legalPanelUnlocked={!!legalUnlockedByCase[activeCase.id]}
                initialDocType={initialDocType}
                onToggleStepApproval={handleToggleStepApproval}
                onRequestLegalPanel={() => {
                  setLegalUnlockedByCase((prev) => ({ ...prev, [activeCase.id]: true }));
                  appendAudit({
                    action: "LEGAL_REQUEST",
                    caseId: activeCase.id,
                    details: "IO explicitly unlocked On-Demand Legal Reference panel (FR-10.1).",
                  });
                }}
                onAddMemoryNote={(text, tag) => {
                  const note: CaseMemoryNote = {
                    id: `mem-${Date.now()}`,
                    caseId: activeCase.id,
                    author: user.displayName,
                    createdAt: formatIstTimestamp(new Date()),
                    text,
                    tag,
                  };
                  setMemoryNotes((prev) => [note, ...prev]);
                }}
                onGenerateDoc={handleGenerateDoc}
                onSaveTemplate={(name, type, description) => {
                  setTemplates((prev) => [
                    ...prev,
                    {
                      id: `tpl-${Date.now()}`,
                      name,
                      type,
                      description,
                      bodyTemplate: "CUSTOM",
                      createdBy: user.displayName,
                      createdAt: formatIstTimestamp(new Date()),
                    },
                  ]);
                }}
                onSelectCitation={(cit) => {
                  setInspectedFile(null);
                  setInspectedCitation(cit);
                }}
              />
            )}

            {activeTab === "AUDIT" && (
              <AuditGovernanceView
                auditLog={auditLog}
                chainValid={chainValid}
                role={user.role}
                activeCase={activeCase}
                ollamaConfig={ollamaConfig}
                onUpdateOllama={setOllamaConfig}
                onExportAudit={handleExportAudit}
                onExportAnonymizedCase={handleExportAnonymizedCase}
              />
            )}
          </div>
        </main>
      </div>

      {/* ==================== CITATION & FILE INSPECTOR DRAWER ==================== */}
      {(inspectedCitation || inspectedFile) && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[var(--overlay)] backdrop-blur-sm">
          <div className="drawer-enter flex h-full w-full max-w-2xl flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-lg)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                <FileSearch className="h-4 w-4 text-[var(--info)]" />
                {inspectedCitation
                  ? `Verified Citation: ${inspectedCitation.fileName} (Row ${inspectedCitation.rowNumber})`
                  : `Raw Evidence File: ${inspectedFile?.fileName}`}
              </div>
              <button
                type="button"
                onClick={() => {
                  setInspectedCitation(null);
                  setInspectedFile(null);
                }}
                className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              {inspectedSourceFile && (
                <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-[11px]">
                  <div className="text-[var(--text-secondary)]">
                    Read-Only Path:{" "}
                    <span className="text-[var(--info)]">{inspectedSourceFile.readOnlyPath}</span>
                  </div>
                  <div className="mt-1 break-all text-[var(--text-secondary)]">
                    SHA-256:{" "}
                    <span className="text-emerald-400">{inspectedSourceFile.sha256}</span>
                  </div>
                </div>
              )}

              {inspectedCitation && (
                <div className="rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3">
                  <div className="text-[10px] font-bold uppercase text-[var(--accent)]">
                    Cited Excerpt ({inspectedCitation.crimeNumber})
                  </div>
                  <div className="mt-1 font-mono text-xs text-[var(--text-primary)]">
                    {inspectedCitation.excerpt}
                  </div>
                </div>
              )}

              {inspectedSourceFile && (
                <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg)]">
                  <div className="border-b border-[var(--border)] px-3 py-2 text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                    Unaltered Original File Content (Line-Numbered)
                  </div>
                  <div className="max-h-[460px] overflow-auto p-2 font-mono text-[11px]">
                    {inspectedSourceFile.rawContent.split("\n").map((line, idx) => {
                      const rowNum = idx + 1;
                      const isTarget = inspectedCitation?.rowNumber === rowNum;
                      return (
                        <div
                          key={rowNum}
                          className={`flex gap-3 px-2 py-0.5 ${
                            isTarget
                              ? "rounded bg-[var(--accent-soft)] font-bold text-[var(--accent)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          <span className="w-7 shrink-0 select-none text-right text-[var(--text-muted)]">
                            {rowNum}
                          </span>
                          <span className="whitespace-pre-wrap break-all">{line}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== NEW CASE MODAL (FR-2.1 & FR-2.2) ==================== */}
      {showNewCaseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Create New Cybercrime Case (FR-2.1 & FR-2.2)
              </h3>
              <button
                type="button"
                onClick={() => setShowNewCaseModal(false)}
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCase} className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <label className="text-[var(--text-secondary)]">Crime Number</label>
                <input
                  required
                  value={newCaseForm.crimeNumber}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, crimeNumber: e.target.value })}
                  placeholder="Cr. No. 215/2026"
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)]">Incident Date</label>
                <input
                  type="date"
                  value={newCaseForm.incidentDate}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, incidentDate: e.target.value })}
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[var(--text-primary)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[var(--text-secondary)]">Case Title</label>
                <input
                  required
                  value={newCaseForm.title}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, title: e.target.value })}
                  placeholder="e.g., Part-Time Task Fraud & Mule Ring"
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)]">Police Station</label>
                <input
                  value={newCaseForm.station}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, station: e.target.value })}
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)]">District</label>
                <input
                  value={newCaseForm.district}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, district: e.target.value })}
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)]">Complainant Name</label>
                <input
                  value={newCaseForm.complainantName}
                  onChange={(e) =>
                    setNewCaseForm({ ...newCaseForm, complainantName: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)]">Reported Loss (INR)</label>
                <input
                  type="number"
                  value={newCaseForm.totalLossInr}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, totalLossInr: e.target.value })}
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[var(--text-primary)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[var(--text-secondary)]">
                  Manually Assigned Read-Only Evidence Folder (FR-2.2)
                </label>
                <input
                  required
                  value={newCaseForm.assignedFolder}
                  onChange={(e) =>
                    setNewCaseForm({ ...newCaseForm, assignedFolder: e.target.value })
                  }
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--info)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[var(--text-secondary)]">Description</label>
                <textarea
                  rows={2}
                  value={newCaseForm.description}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, description: e.target.value })}
                  className="mt-1 w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[var(--text-primary)]"
                />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowNewCaseModal(false)}
                  className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[var(--accent)] px-4 py-1.5 font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                >
                  Create Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
