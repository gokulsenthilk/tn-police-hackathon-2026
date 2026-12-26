"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Briefcase,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSearch,
  FolderOpen,
  GitBranch,
  Landmark,
  Link2,
  Lock,
  LogOut,
  Menu,
  MessageSquareText,
  Monitor,
  PhoneCall,
  Plus,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  Wallet,
  X,
} from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import { Button, Input, SearchableSelect, SegmentedControl, Textarea } from "@/components/ui";
import {
  deriveInvestigativeSteps,
  findCrossCaseLinks,
} from "@/lib/analytics";
import { runDeterministicInvestigationQuery } from "@/lib/chatEngine";
import { formatInr, formatIstTimestamp, sha256Hex } from "@/lib/crypto";
import { generateCaseDocument, validateMandatoryFields } from "@/lib/docGenerator";
import { detectRecordType, parseEvidenceContent } from "@/lib/parser";
import {
  autoDetectMapping,
  base64ToBytes,
  bytesToBase64,
  inferNcrpCaseFields,
  inspectWorkbook,
  isExcelFileName,
  parseMappedTrailRows,
  parseNcrpCsvContent,
  sheetMatrixToCsv,
} from "@/lib/excelIntake";
import { WorkbenchAccount } from "@/lib/financialWorkbench";
import {
  createInitialCases,
  DEFAULT_OLLAMA_CONFIG,
  DEFAULT_TEMPLATES,
  DEMO_USERS,
  INITIAL_BANK_REQUESTS,
  INITIAL_MEMORY_NOTES,
} from "@/lib/seedData";
import {
  AuditLogEntry,
  BankInfoRequest,
  BankRequestStatus,
  CaseMemoryNote,
  ChatMessage,
  Citation,
  ColumnMapping,
  DocTemplate,
  DocTemplateType,
  EvidenceFile,
  EvidenceRecordType,
  GeneratedDocument,
  HoldStatus,
  InvestigationCase,
  InvestigativeStep,
  OllamaConfig,
  UserRole,
  WalletAlertKind,
  WalletWatchAlert,
} from "@/lib/types";
import EvidenceIntakeView from "./EvidenceIntakeView";
import InvestigationChatView from "./InvestigationChatView";
import AnalyticsView from "./AnalyticsView";
import CoWorkDocsView from "./CoWorkDocsView";
import AuditGovernanceView from "./AuditGovernanceView";
import FinancialWorkbenchView from "./FinancialWorkbenchView";
import CaseDashboardView, { NcrpDashboardLoadResult } from "./CaseDashboardView";
import { NcrpLoadRequest } from "./NcrpUploadModal";
import CryptoWorkbenchView from "./CryptoWorkbenchView";
import TelecomWorkbenchView from "./TelecomWorkbenchView";
import CourtReportView from "./CourtReportView";

type NavTab =
  | "DASHBOARD"
  | "CHAT"
  | "EVIDENCE"
  | "FINANCIAL"
  | "CRYPTO"
  | "TELECOM"
  | "REPORT"
  | "ANALYTICS"
  | "COWORK"
  | "AUDIT";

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
  const [activeTab, setActiveTab] = useState<NavTab>("DASHBOARD");
  const [istClock, setIstClock] = useState<string>("");
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isDesktopNav, setIsDesktopNav] = useState(false);
  const viewShellRef = useRef<HTMLDivElement>(null);

  // Per-case isolated Chat History (FR-2.4, FR-11.1, FR-11.3)
  const [chatByCase, setChatByCase] = useState<Record<string, ChatMessage[]>>({});
  const [isSendingChat, setIsSendingChat] = useState(false);

  // CoWork State
  const [stepApprovals, setStepApprovals] = useState<
    Record<string, { approved: boolean; approvedBy?: string; approvedAt?: string }>
  >({});
  const [legalUnlockedByCase, setLegalUnlockedByCase] = useState<Record<string, boolean>>({});
  const [memoryNotes, setMemoryNotes] = useState<CaseMemoryNote[]>(INITIAL_MEMORY_NOTES);
  const [bankRequests, setBankRequests] = useState<BankInfoRequest[]>(INITIAL_BANK_REQUESTS);
  const [walletLabelsByCase, setWalletLabelsByCase] = useState<Record<string, Record<string, string>>>({});
  const [walletAlerts, setWalletAlerts] = useState<WalletWatchAlert[]>([]);
  const [excelFocusFileId, setExcelFocusFileId] = useState<string | null>(null);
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
  const [showNcrpUploadModal, setShowNcrpUploadModal] = useState(false);
  const [highlightedCaseId, setHighlightedCaseId] = useState<string | null>(null);
  const [ncrpLoadResult, setNcrpLoadResult] = useState<NcrpDashboardLoadResult | null>(null);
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

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktopNav(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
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

  useEffect(() => {
    viewShellRef.current?.scrollTo({ top: 0 });
  }, [activeTab, activeCaseId]);

  const sidebarCollapsed = navCollapsed && isDesktopNav;
  const isMultiCaseDashboard = activeTab === "DASHBOARD";
  const sidebarSelectedCaseId = isMultiCaseDashboard ? null : activeCase.id;

  const openCaseWorkspace = (caseId: string, tab: NavTab = "CHAT") => {
    setActiveCaseId(caseId);
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  const handleSidebarCaseClick = (c: InvestigationCase) => {
    setActiveCaseId(c.id);
    setMobileNavOpen(false);
    if (activeTab === "DASHBOARD") {
      setActiveTab("CHAT");
    }
    appendAudit({
      action: "CASE_ACCESS",
      caseId: c.id,
      details: `Opened case ${c.crimeNumber} (${c.title}).`,
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (inspectedCitation || inspectedFile) {
        setInspectedCitation(null);
        setInspectedFile(null);
        return;
      }
      if (showNcrpUploadModal) {
        setShowNcrpUploadModal(false);
        return;
      }
      if (showNewCaseModal) {
        setShowNewCaseModal(false);
        return;
      }
      if (mobileNavOpen) setMobileNavOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inspectedCitation, inspectedFile, showNewCaseModal, showNcrpUploadModal, mobileNavOpen]);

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

  const mappingFile =
    activeCase.files.find(
      (f) => f.id === excelFocusFileId && f.status === "READY" && f.excelSheets?.length
    ) ||
    activeCase.files.find((f) => f.status === "READY" && f.excelSheets?.length) ||
    null;

  // Handlers
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    let data: { ok: boolean; error?: string; user?: AuthUser };
    if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "true") {
      const account = DEMO_USERS.find(
        (u) => u.username.toLowerCase() === loginUsername.trim().toLowerCase()
      );
      if (!account || loginPassword !== account.passwordHash.replace(/^demo:/, "")) {
        data = { ok: false, error: "Invalid username or password." };
      } else {
        data = {
          ok: true,
          user: {
            username: account.username,
            displayName: account.displayName,
            badgeId: account.badgeId,
            role: account.role,
            station: account.station,
            district: account.district,
          },
        };
      }
    } else {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginUsername, password: loginPassword }),
      });
      data = await res.json();
      if (!res.ok) data.ok = false;
    }
    if (!data.ok || !data.user) {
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
    let ok = false;
    if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "true") {
      const account = DEMO_USERS.find(
        (u) => u.username.toLowerCase() === user.username.toLowerCase()
      );
      ok = Boolean(account && unlockPassword === account.passwordHash.replace(/^demo:/, ""));
    } else {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: user.username, password: unlockPassword }),
      });
      ok = res.ok;
    }
    if (!ok) {
      setUnlockError("Incorrect password. Try tnpolice@2026 (IO) or admin@2026 (Admin).");
      return;
    }
    setIsLocked(false);
    setUnlockPassword("");
    lastActivityRef.current = Date.now();
  };

  const handleUploadFile = async (file: File) => {
    if (!user || user.role !== "IO") return;
    const ext = file.name.split(".").pop()?.toLowerCase() || "txt";
    const excel = isExcelFileName(file.name);
    let rawContent = "";
    let sha256 = "";
    let detectedType: EvidenceRecordType = "UNSUPPORTED";
    let excelFields: Partial<EvidenceFile> = {};

    if (excel) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      sha256 = await sha256Hex(bytes);
      try {
        const view = inspectWorkbook(bytes);
        rawContent = sheetMatrixToCsv(view.headers, view.allRows);
        const headerBlob = view.headers.join(" ").toLowerCase();
        detectedType =
          /crypto|usdt/i.test(file.name) ||
          headerBlob.includes("tx_hash") ||
          headerBlob.includes("from_wallet")
            ? "CRYPTO"
            : "NCRP_TRAIL";
        excelFields = {
          sheetName: view.selectedSheet,
          excelSheets: view.sheets,
          excelHeaders: view.headers,
          excelPreview: view.previewRows,
          columnMapping: view.mapping,
          workbookBase64: bytesToBase64(bytes),
        };
      } catch {
        rawContent = "";
        detectedType = "UNSUPPORTED";
      }
    } else {
      rawContent = await file.text();
      sha256 = await sha256Hex(rawContent);
      detectedType = detectRecordType(file.name, rawContent);
      if (detectedType === "NCRP_TRAIL") {
        const parsed = parseNcrpCsvContent({
          caseId: activeCase.id,
          fileId: "preview",
          fileName: file.name,
          rawContent,
        });
        excelFields = {
          sheetName: "CSV",
          excelSheets: ["CSV"],
          excelHeaders: parsed.headers,
          excelPreview: rawContent
            .split("\n")
            .slice(1, 9)
            .map((line) => line.split(",")),
          columnMapping: autoDetectMapping(parsed.headers),
        };
      }
    }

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
      warnings: excel && detectedType === "UNSUPPORTED" ? ["Unable to read workbook. Save as .xlsx and retry."] : [],
      ...excelFields,
    };

    setCases((prev) =>
      prev.map((c) =>
        c.id === activeCase.id ? { ...c, files: [...c.files, newFile] } : c
      )
    );
    if (excel || detectedType === "NCRP_TRAIL") setExcelFocusFileId(newFile.id);

    appendAudit({
      action: "FOLDER_SCAN",
      caseId: activeCase.id,
      sourceRef: file.name,
      details: `Scanned & hashed ${file.name} (SHA-256: ${sha256.slice(0, 16)}…, type: ${detectedType}). Awaiting IO parse confirmation (FR-3.3).`,
    });
  };

  const handleChangeSheet = (fileId: string, sheetName: string) => {
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== activeCase.id) return c;
        return {
          ...c,
          files: c.files.map((f) => {
            if (f.id !== fileId || !f.workbookBase64) return f;
            const view = inspectWorkbook(base64ToBytes(f.workbookBase64), sheetName);
            return {
              ...f,
              sheetName: view.selectedSheet,
              excelHeaders: view.headers,
              excelPreview: view.previewRows,
              columnMapping: view.mapping,
              rawContent: sheetMatrixToCsv(view.headers, view.allRows),
              status: "READY",
            };
          }),
        };
      })
    );
    appendAudit({
      action: "EXCEL_MAP",
      caseId: activeCase.id,
      sourceRef: fileId,
      details: `Selected worksheet "${sheetName}" for column mapping.`,
    });
  };

  const handleChangeMapping = (fileId: string, mapping: ColumnMapping) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === activeCase.id
          ? {
              ...c,
              files: c.files.map((f) => (f.id === fileId ? { ...f, columnMapping: mapping } : f)),
            }
          : c
      )
    );
  };

  const handleCreateHoldRequest = (account: WorkbenchAccount) => {
    if (!user || user.role !== "IO") return;
    const now = formatIstTimestamp(new Date());
    const req: BankInfoRequest = {
      id: `req-${Date.now()}`,
      caseId: activeCase.id,
      kind: "HOLD",
      targetLabel: `${account.bankName || "Bank"} ${account.accountNumber}`,
      accountNumber: account.accountNumber,
      bankName: account.bankName,
      ifsc: account.ifsc,
      status: "DRAFT",
      approvingOfficer: "",
      dateSent: "",
      responseReceived: "",
      amountHeld: account.amountHeld,
      holdStatus: "HOLD_REQUESTED",
      notes: "Created from Financial Workbench drill-down. DRAFT only — accounts are never auto-frozen.",
      draftNotice:
        "DRAFT Section 94/106 BNSS Bank Hold / Info Request — for officer review. This does not freeze the account.",
      createdAt: now,
      updatedAt: now,
    };
    setBankRequests((prev) => [req, ...prev]);
    appendAudit({
      action: "BANK_REQUEST",
      caseId: activeCase.id,
      sourceRef: account.accountNumber,
      details: `Created DRAFT Section 94/106 BNSS hold/info request for ${account.accountNumber}. No account was frozen.`,
    });
  };

  const handleUpdateRequest = (
    requestId: string,
    patch: Partial<
      Pick<
        BankInfoRequest,
        | "status"
        | "approvingOfficer"
        | "dateSent"
        | "responseReceived"
        | "amountHeld"
        | "holdStatus"
        | "notes"
      >
    >
  ) => {
    if (!user || user.role !== "IO") return;
    const now = formatIstTimestamp(new Date());
    setBankRequests((prev) =>
      prev.map((r) => {
        if (r.id !== requestId) return r;
        const nextStatus = (patch.status || r.status) as BankRequestStatus;
        return {
          ...r,
          ...patch,
          approvingOfficer:
            nextStatus !== "DRAFT" ? r.approvingOfficer || user.displayName : r.approvingOfficer,
          dateSent: nextStatus !== "DRAFT" ? r.dateSent || now : r.dateSent,
          responseReceived:
            nextStatus === "RESPONDED" ? patch.responseReceived || r.responseReceived || now : r.responseReceived,
          holdStatus: (patch.holdStatus || r.holdStatus) as HoldStatus,
          updatedAt: now,
        };
      })
    );
    appendAudit({
      action: "BANK_REQUEST",
      caseId: activeCase.id,
      sourceRef: requestId,
      details: `Updated bank/telecom request ${requestId}${patch.status ? ` to ${patch.status}` : ""}.`,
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
        let nextNcrp = [...(c.parsed.ncrp || [])];
        let nextCrypto = [...(c.parsed.crypto || [])];

        const nextFiles = c.files.map((f) => {
          if (!fileIds.includes(f.id)) return f;
          // Remove old parsed rows for this file before re-parsing
          nextCdr = nextCdr.filter((r) => r.fileId !== f.id);
          nextIpdr = nextIpdr.filter((r) => r.fileId !== f.id);
          nextCaf = nextCaf.filter((r) => r.fileId !== f.id);
          nextBank = nextBank.filter((r) => r.fileId !== f.id);
          nextNotes = nextNotes.filter((r) => r.fileId !== f.id);
          nextNcrp = nextNcrp.filter((r) => r.fileId !== f.id);
          nextCrypto = nextCrypto.filter((r) => r.fileId !== f.id);

          let res = parseEvidenceContent({
            caseId: c.id,
            fileId: f.id,
            fileName: f.fileName,
            recordType: f.assignedType,
            rawContent: f.rawContent,
          });

          if (f.workbookBase64 && f.columnMapping && f.assignedType === "NCRP_TRAIL") {
            const view = inspectWorkbook(base64ToBytes(f.workbookBase64), f.sheetName);
            const mapped = parseMappedTrailRows({
              caseId: c.id,
              fileId: f.id,
              fileName: f.fileName,
              sheetName: view.selectedSheet,
              headers: view.headers,
              rows: view.allRows,
              mapping: f.columnMapping,
              headerRowNumber: view.headerRowNumber,
            });
            res = {
              ...res,
              ncrp: mapped.rows,
              rowsRead: mapped.rows.length,
              rowsRejected: mapped.rejected,
              warnings: mapped.warnings,
            };
          } else if (f.assignedType === "NCRP_TRAIL" && f.columnMapping) {
            const mapped = parseNcrpCsvContent({
              caseId: c.id,
              fileId: f.id,
              fileName: f.fileName,
              rawContent: f.rawContent,
              mapping: f.columnMapping,
              sheetName: f.sheetName,
            });
            res = {
              ...res,
              ncrp: mapped.rows,
              rowsRead: mapped.rows.length,
              rowsRejected: mapped.rejected,
              warnings: mapped.warnings,
            };
          }

          nextCdr.push(...res.cdr);
          nextIpdr.push(...res.ipdr);
          nextCaf.push(...res.caf);
          nextBank.push(...res.bank);
          nextNotes.push(...res.notes);
          nextNcrp.push(...res.ncrp);
          nextCrypto.push(...(res.crypto || []));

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
            ncrp: nextNcrp,
            crypto: nextCrypto,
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
      let status = 200;
      let data: { ok: boolean; error?: string; result?: ReturnType<typeof runDeterministicInvestigationQuery> & { modelVersion: string } };
      if (process.env.NEXT_PUBLIC_STATIC_EXPORT === "true") {
        if (user.role !== "IO") {
          status = 403;
          data = {
            ok: false,
            error:
              "FR-1.3 RBAC Enforcement: Administrator role is not permitted to run Investigation Chat, parse evidence, or generate case documents.",
          };
        } else {
          const deterministic = runDeterministicInvestigationQuery({
            query,
            activeCase,
            allCases: cases,
            previousMessages: prevMsgs,
            requests: bankRequests,
          });
          data = {
            ok: true,
            result: {
              ...deterministic,
              modelVersion: "kaval-local-engine-v1.0.0 (Deterministic Grounded Engine)",
            },
          };
        }
      } else {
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
            requests: bankRequests,
          }),
        });
        status = res.status;
        data = await res.json();
      }

      if (status === 403 || !data.result) {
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
      ncrpId: "Not Available / Pending",
      investigator: user.displayName,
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
      parsed: { cdr: [], ipdr: [], caf: [], bank: [], notes: [], ncrp: [], crypto: [] },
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

  const handleLoadNcrpToDashboard = async (request: NcrpLoadRequest) => {
    if (!user || user.role !== "IO") return;
    const { draft } = request;
    const now = formatIstTimestamp(new Date());
    const fileId = `f-ncrp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const created = request.mode === "new";
    const targetCase =
      request.mode === "existing"
        ? cases.find((c) => c.id === request.existingCaseId)
        : null;
    if (request.mode === "existing" && !targetCase) return;

    const caseId = created ? `case-${Date.now()}` : targetCase!.id;
    const folder = created
      ? `D:\\CyberCrime\\Cases\\NCRP_${(request.ncrpId || caseId).replace(/[^\w.-]+/g, "_")}\\Evidence`
      : targetCase!.assignedFolder;

    let parsedRows;
    let rejected;
    let warnings;
    if (draft.kind === "excel" && draft.workbookBase64) {
      const view = inspectWorkbook(base64ToBytes(draft.workbookBase64), draft.selectedSheet);
      const mapped = parseMappedTrailRows({
        caseId,
        fileId,
        fileName: draft.fileName,
        sheetName: view.selectedSheet,
        headers: view.headers,
        rows: view.allRows,
        mapping: draft.mapping,
        headerRowNumber: view.headerRowNumber,
      });
      parsedRows = mapped.rows;
      rejected = mapped.rejected;
      warnings = mapped.warnings;
    } else {
      const mapped = parseNcrpCsvContent({
        caseId,
        fileId,
        fileName: draft.fileName,
        rawContent: draft.rawContent,
        mapping: draft.mapping,
        sheetName: draft.selectedSheet,
      });
      parsedRows = mapped.rows;
      rejected = mapped.rejected;
      warnings = mapped.warnings;
    }

    const inferred = inferNcrpCaseFields(parsedRows);
    const evidenceFile: EvidenceFile = {
      id: fileId,
      caseId,
      fileName: draft.fileName,
      extension: draft.fileName.split(".").pop()?.toLowerCase() || "xlsx",
      sizeBytes: draft.sizeBytes,
      sha256: draft.sha256,
      detectedType: "NCRP_TRAIL",
      assignedType: "NCRP_TRAIL",
      status: "PARSED",
      ingestedAt: now,
      readOnlyPath: `${folder}\\${draft.fileName}`,
      rawContent: draft.rawContent,
      rowsRead: parsedRows.length,
      rowsRejected: rejected,
      warnings,
      sheetName: draft.selectedSheet,
      excelSheets: draft.sheets,
      excelHeaders: draft.headers,
      excelPreview: draft.previewRows,
      columnMapping: draft.mapping,
      workbookBase64: draft.workbookBase64,
    };

    if (created) {
      const newCase: InvestigationCase = {
        id: caseId,
        crimeNumber: request.crimeNumber || inferred.crimeNo || `Cr. No. ${Math.floor(300 + Math.random() * 600)}/2026`,
        ncrpId: request.ncrpId || inferred.acknowledgementNo || "Not Available / Pending",
        investigator: user.displayName,
        title: request.title || inferred.title,
        titleTa: "NCRP / CFCFRMS பணப் பாதை வழக்கு",
        incidentDate: inferred.incidentDate || new Date().toISOString().slice(0, 10),
        station: user.station,
        district: user.district,
        status: "ACTIVE",
        totalLossInr: request.reportedFraudInr || inferred.reportedFraudInr,
        complainantName: inferred.complainantName || "Not Available / Pending",
        description: `Case created from uploaded NCRP / CFCFRMS file ${draft.fileName}. SHA-256 ${draft.sha256}. ${parsedRows.length} trail row(s) parsed, ${rejected.length} rejected.`,
        assignedFolder: folder,
        outputFolder: `${folder.replace(/\\Evidence$/i, "")}\\_KavalOutput`,
        lastActivity: now,
        files: [evidenceFile],
        parsed: { cdr: [], ipdr: [], caf: [], bank: [], notes: [], ncrp: parsedRows, crypto: [] },
      };
      setCases((prev) => [newCase, ...prev]);
      appendAudit({
        action: "CASE_CREATE",
        caseId,
        sourceRef: draft.fileName,
        details: `Created case ${newCase.crimeNumber} from NCRP upload ${draft.fileName} (SHA-256: ${draft.sha256.slice(0, 16)}…).`,
      });
    } else {
      setCases((prev) =>
        prev.map((c) => {
          if (c.id !== caseId) return c;
          return {
            ...c,
            crimeNumber: request.crimeNumber || c.crimeNumber,
            ncrpId: request.ncrpId || c.ncrpId,
            title: request.title || c.title,
            totalLossInr: request.reportedFraudInr || c.totalLossInr,
            lastActivity: now,
            files: [...c.files, evidenceFile],
            parsed: {
              ...c.parsed,
              ncrp: [...(c.parsed.ncrp || []), ...parsedRows],
            },
          };
        })
      );
    }

    appendAudit({
      action: "FOLDER_SCAN",
      caseId,
      sourceRef: draft.fileName,
      details: `Dashboard NCRP upload hashed ${draft.fileName} (SHA-256: ${draft.sha256.slice(0, 16)}…).`,
    });
    appendAudit({
      action: "FILE_PARSE",
      caseId,
      sourceRef: draft.fileName,
      details: `Loaded ${draft.fileName} into dashboard case: ${parsedRows.length} rows read, ${rejected.length} rejected.`,
    });

    setActiveCaseId(caseId);
    setHighlightedCaseId(caseId);
    setExcelFocusFileId(null);
    setNcrpLoadResult({
      caseId,
      crimeNumber: request.crimeNumber || inferred.crimeNo || targetCase?.crimeNumber || "",
      title: request.title || inferred.title,
      fileName: draft.fileName,
      rowsRead: parsedRows.length,
      rowsRejected: rejected.length,
      created,
    });
    setShowNcrpUploadModal(false);
    setActiveTab("DASHBOARD");
  };

  // ==================== LOGIN SCREEN (FR-1.1) ====================
  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--bg)]">
        <div className="demo-bar">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="topbar-badge">
              <span className="live-dot" />
              OFFLINE DEMO
            </span>
            <span className="hidden text-[11px] font-medium text-[var(--topbar-fg)] sm:inline">
              Synthetic Case Data
            </span>
            <span className="topbar-sep hidden sm:inline-block" />
            <span className="hidden items-center gap-1.5 text-[11px] text-[var(--topbar-muted)] md:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--topbar-ok)]" />
              AI Output is Decision Support Only
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="topbar-pill hidden font-mono text-[10px] text-[var(--topbar-muted)] sm:inline-flex">
              <Monitor className="h-3 w-3 text-[var(--topbar-fg)]" />
              127.0.0.1:3001
            </span>
            <ThemeToggle />
          </div>
        </div>
        <div className="login-shell flex flex-1 items-center justify-center p-6">
          <div className="k-panel w-full max-w-[440px] overflow-hidden shadow-[var(--shadow-lg)]">
            <div className="login-card-head border-b border-[var(--border)] bg-[var(--surface-inset)] px-7 py-6">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Shield className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[var(--accent)]">
                    Tamil Nadu Police · Cyber Crime Wing
                  </div>
                  <h1 className="mt-0.5 text-lg font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                    Kaval AI Investigator
                  </h1>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                Offline investigation workstation for digital evidence analysis, link correlation, and case drafting. Sign in with your officer credentials.
              </p>
            </div>

            <div className="login-card-body p-7">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">Username</label>
                  <Input
                    type="text"
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">Password</label>
                  <Input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                {loginError && (
                  <div className="k-callout k-callout-crit">
                    <span>{loginError}</span>
                  </div>
                )}
                <Button type="submit" variant="primary" size="lg" fullWidth>
                  Sign In to Workstation
                </Button>
              </form>

              <div className="mt-6 border-t border-[var(--border)] pt-5">
                <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  Demo Credentials
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginUsername("io.karthik");
                      setLoginPassword("tnpolice@2026");
                    }}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] px-3 py-2 text-left transition hover:border-[var(--accent)] hover:bg-[var(--surface-hover)]"
                  >
                    <div className="text-[11px] font-semibold text-[var(--text-primary)]">Investigating Officer</div>
                    <div className="mt-0.5 font-mono text-[10px] text-[var(--accent)]">io.karthik</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginUsername("admin.meena");
                      setLoginPassword("admin@2026");
                    }}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] px-3 py-2 text-left transition hover:border-[var(--accent)] hover:bg-[var(--surface-hover)]"
                  >
                    <div className="text-[11px] font-semibold text-[var(--text-primary)]">System Admin</div>
                    <div className="mt-0.5 font-mono text-[10px] text-[var(--text-secondary)]">admin.meena</div>
                  </button>
                </div>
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
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] p-4 sm:p-6">
        <div className="absolute right-3 top-3 sm:right-4 sm:top-4"><ThemeToggle /></div>
        <div className="k-panel w-full max-w-sm p-5 text-center shadow-[var(--shadow-lg)] sm:p-7">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-bold text-[var(--text-primary)]">Workstation Locked</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            Session for <strong className="text-[var(--text-primary)]">{user.displayName}</strong> is locked. Re-enter your password to resume.
          </p>
          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <Input
              type="password"
              value={unlockPassword}
              onChange={(e) => setUnlockPassword(e.target.value)}
              placeholder="Enter password"
            />
            {unlockError && <div className="text-xs font-medium text-[var(--crit)]">{unlockError}</div>}
            <Button type="submit" variant="primary" fullWidth>
              Unlock Session
            </Button>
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

  const workspaceNavItems = [
    { id: "DASHBOARD", label: "Case Dashboard", ta: "வழக்கு பலகை", icon: Briefcase },
    { id: "CHAT", label: "Investigation Chat", ta: "விசாரணை உரையாடல்", icon: MessageSquareText },
    { id: "EVIDENCE", label: "Evidence Intake", ta: "ஆதார கோப்பு சேகரிப்பு", icon: FolderOpen },
    { id: "FINANCIAL", label: "Financial Workbench", ta: "நிதி விசாரணை பணிமனை", icon: Landmark },
    { id: "CRYPTO", label: "Crypto / USDT", ta: "கிரிப்டோ", icon: Wallet },
    { id: "TELECOM", label: "Telecom", ta: "தொலைத்தொடர்பு", icon: PhoneCall },
    { id: "REPORT", label: "Court Report", ta: "நீதிமன்ற அறிக்கை", icon: FileSearch },
    { id: "ANALYTICS", label: "Graph & Timeline", ta: "தொடர்பு வரைபடம் & காலவரிசை", icon: GitBranch },
    { id: "COWORK", label: "CoWork & Drafts", ta: "நடவடிக்கை & ஆவண வரைவு", icon: Sparkles },
    { id: "AUDIT", label: "Audit & Governance", ta: "தணிக்கை பதிவு & நிர்வாகம்", icon: ShieldCheck },
  ] as const;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[var(--bg)] text-[var(--text-primary)]">
      {/* ==================== FIXED TOP NAVIGATION SHELL ==================== */}
      <div className="sticky top-0 z-30">
        {/* System Utility Bar */}
        <div className="demo-bar">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="topbar-badge">
              <span className="live-dot" />
              OFFLINE DEMO
            </span>
            <span className="hidden text-[11px] font-medium text-[var(--topbar-fg)] sm:inline">
              Synthetic Case Data
            </span>
            <span className="topbar-sep hidden md:inline-block" />
            <span className="hidden items-center gap-1.5 text-[11px] text-[var(--topbar-muted)] md:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--topbar-ok)]" />
              AI Output is Decision Support Only
            </span>
          </div>

          <div className="flex items-center gap-2.5 font-mono text-[11px]">
            <div className="topbar-pill" title="Air-gapped local workstation">
              <Monitor className="h-3 w-3 text-[var(--topbar-muted)]" />
              <span className="font-semibold text-[var(--topbar-fg)]">TN-CCPS-WS-01</span>
              <span className="hidden text-[10px] text-[var(--topbar-muted)] sm:inline">127.0.0.1</span>
            </div>
            <span className="topbar-sep hidden sm:inline-block" />
            <div className="flex items-center gap-1.5 tabular-nums text-[var(--topbar-clock)]">
              <Clock className="h-3 w-3 shrink-0 opacity-80" />
              <span className="topbar-clock-full font-medium">{istClock || "—"}</span>
            </div>
          </div>
        </div>

        {/* Fixed Primary Top Navbar with Brand + Workspace Tabs + Session Controls */}
        <div className="k-topnav">
          {/* Left: Mobile Drawer Button + Brand */}
          <div className="k-topnav-brand">
            <button
              type="button"
              className="rounded-md p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] lg:hidden"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open cases sidebar"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]">
              <Shield className="h-4 w-4" />
            </div>
            <div className="k-topnav-brand-copy leading-tight">
              <div className="text-[9.5px] font-bold uppercase tracking-[0.15em] text-[var(--accent)]">
                TN Police · CCW
              </div>
              <div className="k-topnav-brand-title text-[13px] font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                Kaval Investigator
              </div>
            </div>
          </div>

          {/* Center: Fixed Horizontal Workspace Tabs */}
          <nav className="k-topnav-tabs" aria-label="Workspace navigation">
            {workspaceNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={`${item.label} · ${item.ta}`}
                  onClick={() => setActiveTab(item.id)}
                  className={`k-topnav-tab ${active ? "active" : ""}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Role Switcher, Theme, Lock & Sign Out */}
          <div className="k-topnav-actions">
            <div className="hidden md:block">
              <SegmentedControl
                ariaLabel="Active role"
                size="sm"
                value={user.role}
                onChange={handleRoleSwitch}
                options={[
                  { value: "IO", label: "IO" },
                  { value: "ADMIN", label: "Admin" },
                ]}
              />
            </div>

            <ThemeToggle compact />

            <span className="hidden h-5 w-px bg-[var(--border)] sm:inline-block" />

            <Button
              variant="outline"
              size="sm"
              icon={<Lock className="h-3.5 w-3.5" />}
              title="Lock Workstation"
              onClick={() => {
                setIsLocked(true);
                appendAudit({
                  action: "SCREEN_LOCK",
                  details: "Officer manually locked application screen (FR-1.4).",
                });
              }}
            >
              <span className="hidden xl:inline">Lock</span>
            </Button>
            <Button
              variant="icon"
              size="sm"
              aria-label="Log out"
              title="Sign out"
              onClick={() => {
                appendAudit({ action: "LOGOUT", details: `Logged out ${user.username}.` });
                setUser(null);
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {/* ==================== BODY: LEFT CASES SIDEBAR + MAIN WORKSPACE ==================== */}
      <div className="flex min-h-0 flex-1">
        {mobileNavOpen && (
          <button
            aria-label="Close cases drawer"
            className="fixed inset-0 z-40 bg-[var(--overlay)] lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          />
        )}

        <aside
          className={`sidebar ${sidebarCollapsed ? "collapsed" : ""} ${
            mobileNavOpen ? "mobile-open" : ""
          } lg:sticky lg:top-[var(--topnav-total-h)] lg:h-[calc(100vh-var(--topnav-total-h))]`}
        >
          {/* Left Navbar Header: Cases */}
          <div className="sidebar-head flex items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-3">
            <div className="brand-copy flex min-w-0 items-center gap-2">
              <Briefcase className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-primary)]">
                Cases
              </span>
              <span className="k-badge font-mono !px-1.5 !py-0 !text-[10px]">
                {cases.length}
              </span>
            </div>

            <div className="flex items-center gap-1">
              {user.role === "IO" && !sidebarCollapsed && (
                <button
                  type="button"
                  onClick={() => setShowNewCaseModal(true)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2 py-1 text-[10.5px] font-semibold text-[var(--accent)] transition hover:opacity-85"
                >
                  <Plus className="h-3 w-3" /> New
                </button>
              )}
              <button
                type="button"
                className="hidden rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] lg:inline-flex"
                onClick={toggleNavCollapsed}
                aria-label={navCollapsed ? "Expand cases sidebar" : "Collapse cases sidebar"}
                title={navCollapsed ? "Expand cases" : "Collapse cases"}
              >
                {navCollapsed ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] lg:hidden"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close cases sidebar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Cases List (Expanded vs Collapsed) */}
          {sidebarCollapsed ? (
            <div className="flex flex-1 flex-col items-center gap-2 overflow-y-auto py-3">
              {cases.map((c) => {
                const isAct = sidebarSelectedCaseId === c.id;
                const shortNo = c.crimeNumber.replace(/Cr\.\s*No\.\s*/i, "").split("/")[0] || "C";
                return (
                  <button
                    key={c.id}
                    type="button"
                    data-tip={`${c.crimeNumber} — ${c.title}`}
                    aria-current={isAct ? "true" : undefined}
                    onClick={() => handleSidebarCaseClick(c)}
                    className={`nav-item !h-10 !w-10 !justify-center !p-0 font-mono text-[11px] font-bold ${
                      isAct ? "active" : ""
                    }`}
                  >
                    #{shortNo}
                  </button>
                );
              })}
              {user.role === "IO" && (
                <button
                  type="button"
                  data-tip="New Case"
                  onClick={() => setShowNewCaseModal(true)}
                  className="nav-item mt-1 !h-9 !w-9 !justify-center border border-dashed border-[var(--border-strong)] !p-0 text-[var(--accent)]"
                  aria-label="Create new case"
                >
                  <Plus className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <div className="case-copy flex-1 space-y-1.5 overflow-y-auto p-2.5">
              {cases.map((c) => {
                const isAct = sidebarSelectedCaseId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-current={isAct ? "true" : undefined}
                    onClick={() => handleSidebarCaseClick(c)}
                    className={`w-full rounded-lg border p-2.5 text-left transition ${
                      isAct
                        ? "border-[var(--accent)]/60 bg-[var(--accent-soft)]"
                        : "border-[var(--border)] bg-[var(--surface-inset)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[11px] font-bold text-[var(--accent)]">
                        {c.crimeNumber}
                      </span>
                      <span className="rounded bg-[var(--surface)] px-1.5 py-0.5 text-[9.5px] font-medium text-[var(--text-secondary)]">
                        {c.district}
                      </span>
                    </div>
                    <div className="mt-1 line-clamp-2 text-xs font-semibold leading-snug text-[var(--text-primary)]">
                      {c.title}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                      <span>{formatInr(c.totalLossInr)}</span>
                      <span>{c.files.length} files</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Sidebar Footer: Active Officer + Auto-lock */}
          <div className="mt-auto space-y-2.5 border-t border-[var(--border)] p-3 text-[11px] text-[var(--text-secondary)]">
            <div className="footer-copy flex items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[10.5px] font-bold text-[var(--accent)]">
                {user.displayName
                  .split(" ")
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join("")}
              </div>
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate text-[11.5px] font-semibold text-[var(--text-primary)]">
                  {user.displayName}
                </div>
                <div className="truncate font-mono text-[9.5px] text-[var(--text-muted)]">
                  {user.badgeId} · {user.role}
                </div>
              </div>
            </div>

            <div className="footer-copy flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2">
              <span className="text-[10.5px] text-[var(--text-muted)]">Auto-lock</span>
              <SearchableSelect
                size="sm"
                fullWidth={false}
                className="w-[92px]"
                value={inactivityMinutes}
                onChange={setInactivityMinutes}
                options={[
                  { value: 5, label: "5 min" },
                  { value: 15, label: "15 min" },
                  { value: 30, label: "30 min" },
                ]}
                aria-label="Auto-lock timeout"
              />
            </div>

            <div className="footer-copy md:hidden">
              <SegmentedControl
                ariaLabel="Active role"
                size="sm"
                value={user.role}
                onChange={handleRoleSwitch}
                options={[
                  { value: "IO", label: "IO" },
                  { value: "ADMIN", label: "Admin" },
                ]}
              />
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="workspace-main">
          {/* Single-case dossier bar — hidden on the all-cases dashboard */}
          {!isMultiCaseDashboard && (
            <header className="case-header">
              {/* Left: Accent rail + Case Identity */}
              <div className="case-identity">
                <span className="hidden h-9 w-[3px] shrink-0 rounded-full bg-[var(--accent)] sm:block" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="case-crime-tag">{activeCase.crimeNumber}</span>
                    <h1 className="case-title truncate">
                      {activeCase.title}
                    </h1>
                    <span className="k-badge k-badge-info !py-0.5 !text-[9.5px] uppercase tracking-wider">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--info)]" />
                      {activeCase.status}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--text-secondary)]">
                    {activeCase.titleTa && (
                      <>
                        <span lang="ta" className="case-title-ta font-ta truncate">
                          {activeCase.titleTa}
                        </span>
                        <span className="hidden text-[var(--border-strong)] md:inline">·</span>
                      </>
                    )}
                    <span className="inline-flex min-w-0 items-center gap-1 text-[var(--text-muted)]">
                      <Building2 className="h-3 w-3 shrink-0" />
                      <span className="min-w-0 break-words">{activeCase.station}</span>
                    </span>
                    <span className="text-[var(--border-strong)]">·</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[var(--text-muted)]">
                      <Calendar className="h-3 w-3 shrink-0" />
                      {activeCase.incidentDate}
                    </span>
                    <span className="hidden text-[var(--border-strong)] xl:inline">·</span>
                    <span className="hidden items-center gap-1 text-[var(--text-muted)] xl:inline-flex">
                      <User className="h-3 w-3" />
                      {activeCase.complainantName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Telemetry Stat + Interactive Cross-Case Links */}
              <div className="case-stat-group shrink-0">
                <div className="case-stat">
                  <span className="case-stat-label">Reported Loss</span>
                  <span className="case-stat-value text-[var(--accent)]">
                    {formatInr(activeCase.totalLossInr)}
                  </span>
                </div>

                {crossCaseMatches.length > 0 && (
                  <>
                    <span className="h-7 w-px bg-[var(--border)]" />
                    <div className="cross-link-wrap relative">
                      <button
                        type="button"
                        onClick={() => setActiveTab("ANALYTICS")}
                        className="cross-link-trigger"
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        <span>
                          {crossCaseMatches.length} Cross-Case Link{crossCaseMatches.length > 1 ? "s" : ""}
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 opacity-75" />
                      </button>

                      {/* Hover Peek Popover */}
                      <div className="cross-link-popover">
                        <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            Shared Entities Detected
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-[var(--accent)]">
                            Click to open Graph
                          </span>
                        </div>
                        <div className="mt-2 space-y-1.5">
                          {crossCaseMatches.slice(0, 5).map((m, idx) => (
                            <div
                              key={`${m.entityType}-${m.entityValue}-${idx}`}
                              className="flex items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--surface-inset)] px-2.5 py-1.5 text-[11px]"
                            >
                              <span className="font-mono text-[9.5px] font-bold uppercase text-[var(--text-muted)]">
                                {m.entityType.replace("_", " ")}
                              </span>
                              <span className="truncate font-mono font-semibold text-[var(--text-primary)]">
                                {m.entityValue}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </header>
          )}

          {/* Active View */}
          <div
            ref={viewShellRef}
            className={`view-enter view-shell min-h-0 flex-1 ${
              activeTab === "CHAT" ? "view-shell-chat overflow-hidden p-4" : "view-shell-scroll overflow-y-auto p-5"
            }`}
          >
            {activeTab === "DASHBOARD" && (
              <CaseDashboardView
                cases={cases}
                requests={bankRequests}
                role={user.role}
                highlightedCaseId={highlightedCaseId}
                loadResult={ncrpLoadResult}
                uploadOpen={showNcrpUploadModal}
                onOpenUpload={() => setShowNcrpUploadModal(true)}
                onCloseUpload={() => setShowNcrpUploadModal(false)}
                onLoadNcrp={handleLoadNcrpToDashboard}
                onDismissLoadResult={() => setNcrpLoadResult(null)}
                onOpenCase={(caseId) => openCaseWorkspace(caseId, "CHAT")}
                onOpenWalletIntel={(caseId) => {
                  openCaseWorkspace(caseId, "CRYPTO");
                  appendAudit({
                    action: "CASE_ACCESS",
                    caseId,
                    details: `Opened case ${caseId} on Crypto / Wallet Intel from the Case Dashboard.`,
                  });
                }}
              />
            )}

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
                onChangeSheet={handleChangeSheet}
                onChangeMapping={handleChangeMapping}
              />
            )}

            {activeTab === "FINANCIAL" && (
              <FinancialWorkbenchView
                activeCase={activeCase}
                role={user.role}
                requests={bankRequests}
                mappingFile={mappingFile}
                onUploadFile={handleUploadFile}
                onChangeSheet={handleChangeSheet}
                onChangeMapping={handleChangeMapping}
                onConfirmParse={handleConfirmParse}
                onSelectCitation={(cit) => {
                  setInspectedFile(null);
                  setInspectedCitation(cit);
                }}
                onCreateHoldRequest={handleCreateHoldRequest}
                onUpdateRequest={handleUpdateRequest}
              />
            )}

            {activeTab === "CRYPTO" && (
              <CryptoWorkbenchView
                activeCase={activeCase}
                role={user.role}
                entityLabels={walletLabelsByCase[activeCase.id] || {}}
                alerts={walletAlerts}
                onUploadFile={handleUploadFile}
                onSelectCitation={(cit) => {
                  setInspectedFile(null);
                  setInspectedCitation(cit);
                }}
                onEditEntity={(address, label) => {
                  if (user.role !== "IO") return;
                  setWalletLabelsByCase((prev) => ({
                    ...prev,
                    [activeCase.id]: {
                      ...(prev[activeCase.id] || {}),
                      [address]: label,
                    },
                  }));
                  appendAudit({
                    action: "WALLET_ENTITY_EDIT",
                    caseId: activeCase.id,
                    sourceRef: address,
                    details: `Assigned investigator entity label "${label}" to wallet ${address}. Evidence attribution unchanged.`,
                  });
                }}
                onCreateAlert={(params) => {
                  if (user.role !== "IO") return;
                  const alert: WalletWatchAlert = {
                    id: `walert-${Date.now()}`,
                    caseId: activeCase.id,
                    address: params.address,
                    kind: params.kind as WalletAlertKind,
                    thresholdAmount: params.thresholdAmount,
                    note: params.note,
                    createdAt: formatIstTimestamp(new Date()),
                    createdBy: user.displayName,
                    active: true,
                  };
                  setWalletAlerts((prev) => [alert, ...prev]);
                  appendAudit({
                    action: "WALLET_ALERT",
                    caseId: activeCase.id,
                    sourceRef: params.address,
                    details: `Created local ${params.kind} watchlist alert for ${params.address}${
                      params.thresholdAmount != null ? ` (threshold ${params.thresholdAmount})` : ""
                    }.`,
                  });
                }}
                onWalletAction={(action, details, sourceRef) => {
                  appendAudit({
                    action,
                    caseId: activeCase.id,
                    sourceRef,
                    details,
                  });
                }}
              />
            )}

            {activeTab === "TELECOM" && (
              <TelecomWorkbenchView
                activeCase={activeCase}
                onSelectCitation={(cit) => {
                  setInspectedFile(null);
                  setInspectedCitation(cit);
                }}
              />
            )}

            {activeTab === "REPORT" && (
              <CourtReportView
                activeCase={activeCase}
                allCases={cases}
                requests={bankRequests}
                officerName={user.displayName}
                role={user.role}
                onSelectCitation={(cit) => {
                  setInspectedFile(null);
                  setInspectedCitation(cit);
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
        <div
          className="inspector-overlay"
          onClick={() => {
            setInspectedCitation(null);
            setInspectedFile(null);
          }}
        >
          <div
            className="drawer-enter inspector-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Citation inspector"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3.5 sm:px-5">
              <div className="inspector-title flex min-w-0 items-start gap-2 text-sm font-bold text-[var(--text-primary)]">
                <FileSearch className="mt-0.5 h-4 w-4 shrink-0 text-[var(--info)]" />
                <span>
                  {inspectedCitation
                    ? `Verified Citation — ${inspectedCitation.fileName}${inspectedCitation.sheetName ? ` · Sheet ${inspectedCitation.sheetName}` : ""} (Row ${inspectedCitation.rowNumber})`
                    : `Raw Evidence File — ${inspectedFile?.fileName}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setInspectedCitation(null);
                  setInspectedFile(null);
                }}
                className="rounded-md p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                aria-label="Close inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs sm:p-5">
              {inspectedSourceFile && (
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3.5 font-mono text-[11px]">
                  <div className="break-all text-[var(--text-secondary)]">
                    Read-Only Path:{" "}
                    <span className="text-[var(--info)]">{inspectedSourceFile.readOnlyPath}</span>
                  </div>
                  <div className="mt-1 break-all text-[var(--text-secondary)]">
                    SHA-256:{" "}
                    <span className="text-[var(--ok)]">{inspectedSourceFile.sha256}</span>
                  </div>
                </div>
              )}

              {inspectedCitation && (
                <div className="k-callout k-callout-info flex-col gap-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--info)]">
                    Cited Excerpt · {inspectedCitation.crimeNumber}
                  </div>
                  <div className="break-words font-mono text-xs text-[var(--text-primary)]">
                    {inspectedCitation.excerpt}
                  </div>
                </div>
              )}

              {inspectedSourceFile && (
                <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-inset)]">
                  <div className="border-b border-[var(--border)] px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Unaltered Source Content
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
                              ? "rounded bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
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

      {/* ==================== NEW CASE MODAL ==================== */}
      {showNewCaseModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--overlay)] p-0 sm:items-center sm:p-4"
          onClick={() => setShowNewCaseModal(false)}
        >
          <div
            className="k-panel max-h-[92vh] w-full max-w-lg overflow-y-auto shadow-[var(--shadow-lg)] sm:max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="k-panel-head">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Create New Cybercrime Case
              </h3>
              <button
                type="button"
                onClick={() => setShowNewCaseModal(false)}
                className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCase} className="grid gap-3 p-5 text-xs sm:grid-cols-2">
              <div>
                <label className="text-[var(--text-secondary)]">Crime Number</label>
                <Input
                  required
                  value={newCaseForm.crimeNumber}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, crimeNumber: e.target.value })}
                  placeholder="Cr. No. 215/2026"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)]">Incident Date</label>
                <Input
                  type="date"
                  value={newCaseForm.incidentDate}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, incidentDate: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[var(--text-secondary)]">Case Title</label>
                <Input
                  required
                  value={newCaseForm.title}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, title: e.target.value })}
                  placeholder="e.g., Part-Time Task Fraud & Mule Ring"
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)]">Police Station</label>
                <Input
                  value={newCaseForm.station}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, station: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)]">District</label>
                <Input
                  value={newCaseForm.district}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, district: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)]">Complainant Name</label>
                <Input
                  value={newCaseForm.complainantName}
                  onChange={(e) =>
                    setNewCaseForm({ ...newCaseForm, complainantName: e.target.value })
                  }
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)]">Reported Loss (INR)</label>
                <Input
                  type="number"
                  value={newCaseForm.totalLossInr}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, totalLossInr: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[var(--text-secondary)]">
                  Assigned Read-Only Evidence Folder
                </label>
                <Input
                  required
                  value={newCaseForm.assignedFolder}
                  onChange={(e) =>
                    setNewCaseForm({ ...newCaseForm, assignedFolder: e.target.value })
                  }
                  className="mt-1 font-mono text-[11px]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[var(--text-secondary)]">Description</label>
                <Textarea
                  rows={2}
                  value={newCaseForm.description}
                  onChange={(e) => setNewCaseForm({ ...newCaseForm, description: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button type="button" variant="ghost" onClick={() => setShowNewCaseModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Create Case
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
