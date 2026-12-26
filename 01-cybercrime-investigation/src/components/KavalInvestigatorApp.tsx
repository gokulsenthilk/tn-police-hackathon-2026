"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  FileSearch,
  FileText,
  FolderOpen,
  GitBranch,
  HelpCircle,
  Landmark,
  LayoutGrid,
  Link2,
  Lock,
  LogOut,
  Menu,
  MessageSquareText,
  PhoneCall,
  Play,
  Plus,
  Search,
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
import { buildFinancialWorkbench, WorkbenchAccount } from "@/lib/financialWorkbench";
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
import HelpGuideView from "./HelpGuideView";
import GuidedTourOverlay, { GUIDED_TOUR_STEPS } from "./GuidedTourOverlay";
import GlobalEntityFinderModal from "./GlobalEntityFinderModal";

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
  | "AUDIT"
  | "HELP";

type InvestigateSubTab = "FINANCIAL" | "CRYPTO" | "TELECOM" | "ANALYTICS";
type ActionsSubTab = "COWORK" | "REPORT";
type PrimaryNavGroup = "DASHBOARD" | "CHAT" | "EVIDENCE" | "INVESTIGATE" | "ACTIONS" | "AUDIT" | "HELP";

function getPrimaryNavGroup(tab: NavTab): PrimaryNavGroup {
  if (tab === "FINANCIAL" || tab === "CRYPTO" || tab === "TELECOM" || tab === "ANALYTICS") {
    return "INVESTIGATE";
  }
  if (tab === "COWORK" || tab === "REPORT") {
    return "ACTIONS";
  }
  return tab;
}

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
  const [lastInvestigateTab, setLastInvestigateTab] = useState<InvestigateSubTab>("FINANCIAL");
  const [lastActionsTab, setLastActionsTab] = useState<ActionsSubTab>("COWORK");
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

  // Inspector Drawer, Guided Tour, Entity Finder, Language, Text Size, Account Menu, Toast & New Case Modal
  const [inspectedCitation, setInspectedCitation] = useState<Citation | null>(null);
  const [inspectedFile, setInspectedFile] = useState<EvidenceFile | null>(null);
  const [showNewCaseModal, setShowNewCaseModal] = useState(false);
  const [showNcrpUploadModal, setShowNcrpUploadModal] = useState(false);
  const [showEntityFinder, setShowEntityFinder] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState<number | null>(null);
  const [showWelcomeTourBanner, setShowWelcomeTourBanner] = useState(false);
  const [uiLang, setUiLang] = useState<"en" | "ta">("en");
  const [textScale, setTextScale] = useState<"normal" | "large">("normal");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [highlightedCaseId, setHighlightedCaseId] = useState<string | null>(null);
  const [ncrpLoadResult, setNcrpLoadResult] = useState<NcrpDashboardLoadResult | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("kaval-ui-lang");
      if (savedLang === "en" || savedLang === "ta") setUiLang(savedLang);
      const savedScale = localStorage.getItem("kaval-text-scale");
      if (savedScale === "normal" || savedScale === "large") {
        setTextScale(savedScale);
        document.documentElement.dataset.textScale = savedScale;
      }
      if (localStorage.getItem("kaval-tour-seen") !== "1") {
        setShowWelcomeTourBanner(true);
      }
    } catch {
      /* ignore */
    }
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleChangeUiLang = (next: "en" | "ta") => {
    setUiLang(next);
    try {
      localStorage.setItem("kaval-ui-lang", next);
    } catch {
      /* ignore */
    }
    showToast(next === "ta" ? "தமிழ் இடைமுகம் செயல்படுத்தப்பட்டது." : "Interface switched to English.");
  };

  const handleChangeTextScale = (next: "normal" | "large") => {
    setTextScale(next);
    document.documentElement.dataset.textScale = next;
    try {
      localStorage.setItem("kaval-text-scale", next);
    } catch {
      /* ignore */
    }
    showToast(next === "large" ? "Large text enabled." : "Normal text size restored.");
  };

  const dismissWelcomeTour = useCallback(() => {
    setShowWelcomeTourBanner(false);
    try {
      localStorage.setItem("kaval-tour-seen", "1");
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onOutsideClick = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, [accountMenuOpen]);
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
  const isSystemWideView = activeTab === "DASHBOARD" || activeTab === "AUDIT" || activeTab === "HELP";
  const sidebarSelectedCaseId = isSystemWideView ? null : activeCase.id;
  const activeNavGroup = getPrimaryNavGroup(activeTab);

  const navigateToTab = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    setAccountMenuOpen(false);
    if (tab === "FINANCIAL" || tab === "CRYPTO" || tab === "TELECOM" || tab === "ANALYTICS") {
      setLastInvestigateTab(tab);
    } else if (tab === "COWORK" || tab === "REPORT") {
      setLastActionsTab(tab);
    }
  }, []);

  const goToTourStep = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(GUIDED_TOUR_STEPS.length - 1, index));
      const targetTab = GUIDED_TOUR_STEPS[clamped].tab;
      setTourStepIndex(clamped);
      setAccountMenuOpen(false);
      setMobileNavOpen(false);
      navigateToTab(targetTab);
    },
    [navigateToTab]
  );

  const startGuidedTour = useCallback(() => {
    dismissWelcomeTour();
    goToTourStep(0);
  }, [dismissWelcomeTour, goToTourStep]);

  const openCaseWorkspace = (caseId: string, tab: NavTab = "CHAT") => {
    setActiveCaseId(caseId);
    navigateToTab(tab);
    setMobileNavOpen(false);
  };

  const handleSidebarCaseClick = (c: InvestigationCase) => {
    setActiveCaseId(c.id);
    setMobileNavOpen(false);
    if (activeTab === "DASHBOARD" || activeTab === "AUDIT" || activeTab === "HELP") {
      navigateToTab("CHAT");
    }
    appendAudit({
      action: "CASE_ACCESS",
      caseId: c.id,
      details: `Opened case ${c.crimeNumber} (${c.title}).`,
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && user && !isLocked) {
        e.preventDefault();
        setShowEntityFinder((open) => !open);
        return;
      }
      if (e.key !== "Escape") return;
      if (showEntityFinder) {
        setShowEntityFinder(false);
        return;
      }
      if (accountMenuOpen) {
        setAccountMenuOpen(false);
        return;
      }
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
  }, [user, isLocked, showEntityFinder, accountMenuOpen, inspectedCitation, inspectedFile, showNewCaseModal, showNcrpUploadModal, mobileNavOpen]);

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

  const activeFinancialModel = useMemo(
    () => buildFinancialWorkbench(activeCase, bankRequests),
    [activeCase, bankRequests]
  );

  const handleCopySeniorBrief = useCallback(() => {
    const fin = activeFinancialModel.kpis;
    const caseDocsCount = generatedDocs.filter((d) => d.caseId === activeCase.id).length;
    const topStep = activeSteps.find((s) => !s.approved) || activeSteps[0];
    const lines =
      uiLang === "ta"
        ? [
            `வழக்கு சுருக்கம் — ${activeCase.crimeNumber} (${activeCase.status})`,
            `தலைப்பு: ${activeCase.titleTa || activeCase.title}`,
            `காவல் நிலையம்: ${activeCase.station} | தேதி: ${activeCase.incidentDate}`,
            `புகார் இழப்பு: ${formatInr(fin.totalReportedLoss)} | முடக்கம்/நிறுத்தி வைப்பு: ${formatInr(fin.amountHeldFrozen)} | கண்டறிய வேண்டியது: ${formatInr(fin.unresolvedGap)}`,
            `வங்கி கணக்குகள்: ${fin.accountsInvolved} | நிலுவை வங்கி பதில்கள்: ${fin.pendingResponses} | மற்ற வழக்கு தொடர்புகள்: ${crossCaseMatches.length}`,
            `வரைவு ஆவணங்கள்: ${caseDocsCount}`,
            topStep ? `அடுத்த முக்கிய நடவடிக்கை: ${topStep.titleTa || topStep.title}` : "",
          ]
        : [
            `CASE BRIEF — ${activeCase.crimeNumber} (${activeCase.status})`,
            `Title: ${activeCase.title}`,
            `Station: ${activeCase.station} | Incident Date: ${activeCase.incidentDate}`,
            `Reported Loss: ${formatInr(fin.totalReportedLoss)} | Held/Frozen: ${formatInr(fin.amountHeldFrozen)} | Still Untraced: ${formatInr(fin.unresolvedGap)}`,
            `Linked Accounts: ${fin.accountsInvolved} | Pending Bank/Telecom Replies: ${fin.pendingResponses} | Cross-Case Links: ${crossCaseMatches.length}`,
            `Draft Notices Generated: ${caseDocsCount}`,
            topStep ? `Priority Next Step: ${topStep.title}` : "",
          ];
    const text = lines.filter(Boolean).join("\n");
    void navigator.clipboard?.writeText(text);
    showToast(
      uiLang === "ta"
        ? "அதிகாரி சுருக்கம் நகலெடுக்கப்பட்டது — WhatsApp / மின்னஞ்சலில் ஒட்டலாம்."
        : "Senior officer brief copied — ready to paste into WhatsApp or email."
    );
  }, [activeCase, activeFinancialModel, activeSteps, crossCaseMatches.length, generatedDocs, showToast, uiLang]);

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
    showToast(
      `Switched to ${nextUser.role === "IO" ? "Investigating Officer" : "System Admin"} mode`
    );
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
    showToast(`Added ${file.name} — click Process to read records.`);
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
    showToast(`Draft hold notice created for ${account.accountNumber}.`);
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
    showToast("Bank/telecom request status updated.");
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
    showToast(`Processed ${fileIds.length} file${fileIds.length === 1 ? "" : "s"} successfully.`);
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
        showToast(`Extracted text from ${target.fileName}.`);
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
      showToast(nextApproved ? "Step marked as approved." : "Step approval removed.");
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
      return { ok: false, error: "Only Investigating Officers can create case documents. Switch to Officer in the top-right menu." };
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
        error: `Please fill in the required field(s): ${missing.join(", ")} before creating the draft.`,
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
    showToast(`Draft created: ${doc.title}`);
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
    showToast(`Activity log downloaded (${format.toUpperCase()}).`);
  };

  const handleExportAnonymizedCase = (targetCaseId?: string) => {
    if (!user || user.role !== "ADMIN") return;
    const targetCase = cases.find((c) => c.id === targetCaseId) || activeCase;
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
      crimeNumber: "ANON-" + targetCase.id.toUpperCase(),
      district: targetCase.district,
      recordCounts: {
        cdr: targetCase.parsed.cdr.length,
        ipdr: targetCase.parsed.ipdr.length,
        caf: targetCase.parsed.caf.length,
        bank: targetCase.parsed.bank.length,
      },
      redactedSamples: targetCase.files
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
    a.download = `anonymized_${targetCase.id}_FR15_6.json`;
    a.click();
    URL.revokeObjectURL(url);

    appendAudit({
      action: "ANONYMIZED_EXPORT",
      caseId: targetCase.id,
      details: `Exported PII-redacted case bundle for ${targetCase.crimeNumber} per FR-15.6.`,
    });
    showToast(`Privacy-safe export downloaded for ${targetCase.crimeNumber}.`);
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
    showToast(`Case ${created.crimeNumber} created.`);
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
    showToast(
      created
        ? `New case added with ${parsedRows.length} records.`
        : `Updated case with ${parsedRows.length} records.`
    );
  };

  // ==================== LOGIN SCREEN (FR-1.1) ====================
  if (!user) {
    return (
      <div className="relative flex min-h-[100dvh] items-center justify-center bg-[var(--bg)] p-4 sm:p-6 md:p-8">
        <div className="absolute right-3 top-3 sm:right-4 sm:top-4 md:right-6 md:top-6">
          <ThemeToggle />
        </div>
        <div className="k-panel login-card w-full max-w-md overflow-hidden rounded-2xl shadow-2xl">
          <div className="login-card-head border-b border-[var(--border)] bg-[var(--surface-inset)] px-5 py-5 sm:px-6 sm:py-6">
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
              Offline cybercrime investigation assistant for tracing bank transfers, reviewing call records, and drafting official notices. Sign in below to begin.
            </p>
          </div>

          <div className="login-card-body px-5 py-5 sm:px-6 sm:py-6">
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
                Quick Demo Login (Click a role, then Sign In)
              </div>
              <div className="mt-2.5 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setLoginUsername("io.karthik");
                    setLoginPassword("tnpolice@2026");
                  }}
                  className={`rounded-lg border px-3 py-2.5 text-left transition hover:border-[var(--accent)] hover:bg-[var(--surface-hover)] ${
                    loginUsername === "io.karthik"
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface-inset)]"
                  }`}
                >
                  <div className="text-[11.5px] font-semibold text-[var(--text-primary)]">Investigating Officer</div>
                  <div className="mt-0.5 text-[10px] text-[var(--text-secondary)]">Investigate cases & draft notices</div>
                  <div className="mt-1 font-mono text-[10px] text-[var(--accent)]">io.karthik</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginUsername("admin.meena");
                    setLoginPassword("admin@2026");
                  }}
                  className={`rounded-lg border px-3 py-2.5 text-left transition hover:border-[var(--accent)] hover:bg-[var(--surface-hover)] ${
                    loginUsername === "admin.meena"
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface-inset)]"
                  }`}
                >
                  <div className="text-[11.5px] font-semibold text-[var(--text-primary)]">System Admin</div>
                  <div className="mt-0.5 text-[10px] text-[var(--text-secondary)]">View activity log & exports</div>
                  <div className="mt-1 font-mono text-[10px] text-[var(--text-secondary)]">admin.meena</div>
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
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] p-4 sm:p-6">
        <div className="absolute right-3 top-3 sm:right-4 sm:top-4"><ThemeToggle /></div>
        <div className="k-panel lock-card w-full max-w-sm p-5 text-center shadow-[var(--shadow-lg)] sm:p-7">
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

  const pendingFilesCount = activeCase.files.filter((f) => f.status === "READY").length;
  const financialRecordCount =
    (activeCase.parsed.ncrp?.length || 0) + activeCase.parsed.bank.length;
  const cryptoRecordCount = activeCase.parsed.crypto?.length || 0;
  const telecomRecordCount = activeCase.parsed.cdr.length + activeCase.parsed.ipdr.length;
  const approvedStepsCount = activeSteps.filter((s) => s.approved).length;
  const activeCaseDraftCount = generatedDocs.filter((d) => d.caseId === activeCase.id).length;
  const activePendingBankReplies = activeFinancialModel.kpis.pendingResponses;
  const isTa = uiLang === "ta";

  const primaryNavItems: Array<{
    id: Exclude<PrimaryNavGroup, "AUDIT" | "HELP">;
    label: string;
    ta: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    badgeTone?: "warn" | "info";
    onClick: () => void;
  }> = [
    {
      id: "DASHBOARD",
      label: isTa ? "அனைத்து வழக்குகள்" : "All Cases",
      ta: "அனைத்து வழக்குகள்",
      icon: LayoutGrid,
      onClick: () => navigateToTab("DASHBOARD"),
    },
    {
      id: "CHAT",
      label: isTa ? "AI உதவி" : "Ask AI",
      ta: "AI உதவி",
      icon: MessageSquareText,
      onClick: () => navigateToTab("CHAT"),
    },
    {
      id: "EVIDENCE",
      label: isTa ? "வழக்கு கோப்புகள்" : "Case Files",
      ta: "வழக்கு கோப்புகள்",
      icon: FolderOpen,
      badge: pendingFilesCount > 0 ? String(pendingFilesCount) : undefined,
      badgeTone: "warn",
      onClick: () => navigateToTab("EVIDENCE"),
    },
    {
      id: "INVESTIGATE",
      label: isTa ? "விசாரணை" : "Investigate",
      ta: "விசாரணை",
      icon: Search,
      badge: crossCaseMatches.length > 0 ? `${crossCaseMatches.length} links` : undefined,
      badgeTone: "info",
      onClick: () => navigateToTab(lastInvestigateTab),
    },
    {
      id: "ACTIONS",
      label: isTa ? "அறிவிப்புகள் & அறிக்கை" : "Notices & Report",
      ta: "அறிவிப்புகள் & அறிக்கை",
      icon: FileText,
      onClick: () => navigateToTab(lastActionsTab),
    },
  ];

  const investigateSubTabs: Array<{
    id: InvestigateSubTab;
    label: string;
    ta: string;
    icon: React.ComponentType<{ className?: string }>;
    meta?: string;
  }> = [
    {
      id: "FINANCIAL",
      label: isTa ? "பணப் பாதை" : "Money Trail",
      ta: "பணப் பாதை",
      icon: Landmark,
      meta: financialRecordCount > 0 ? `${financialRecordCount} records` : undefined,
    },
    {
      id: "CRYPTO",
      label: isTa ? "கிரிப்டோ" : "Crypto",
      ta: "கிரிப்டோ",
      icon: Wallet,
      meta: cryptoRecordCount > 0 ? `${cryptoRecordCount} hops` : "None",
    },
    {
      id: "TELECOM",
      label: isTa ? "அழைப்பு பதிவுகள்" : "Phone & Calls",
      ta: "தொலைபேசி & அழைப்புகள்",
      icon: PhoneCall,
      meta: telecomRecordCount > 0 ? `${telecomRecordCount} logs` : undefined,
    },
    {
      id: "ANALYTICS",
      label: isTa ? "தொடர்புகள் & காலவரிசை" : "Links & Timeline",
      ta: "தொடர்புகள் & காலவரிசை",
      icon: GitBranch,
      meta: crossCaseMatches.length > 0 ? `${crossCaseMatches.length} cross-case` : undefined,
    },
  ];

  const actionsSubTabs: Array<{
    id: ActionsSubTab;
    label: string;
    ta: string;
    icon: React.ComponentType<{ className?: string }>;
    meta?: string;
  }> = [
    {
      id: "COWORK",
      label: isTa ? "நடவடிக்கைகள் & அறிவிப்புகள்" : "Next Steps & Notices",
      ta: "அடுத்த நடவடிக்கை & அறிவிப்புகள்",
      icon: Sparkles,
      meta: `${approvedStepsCount}/${activeSteps.length} approved`,
    },
    {
      id: "REPORT",
      label: isTa ? "நீதிமன்ற அறிக்கை" : "Court Report",
      ta: "நீதிமன்ற அறிக்கை",
      icon: FileSearch,
      meta: "18 sections",
    },
  ];

  const caseProgressSteps: Array<{
    id: string;
    label: string;
    detail: string;
    state: "done" | "warn" | "pending";
    targetTab: NavTab;
  }> = [
    {
      id: "files",
      label: isTa ? "கோப்புகள்" : "Case Files",
      detail:
        activeCase.files.length === 0
          ? isTa ? "கோப்பு சேர்க்கவும்" : "Add files"
          : pendingFilesCount > 0
            ? isTa ? `${pendingFilesCount} செயலாக்க வேண்டும்` : `${pendingFilesCount} to process`
            : isTa ? `${activeCase.files.length} தயார்` : `${activeCase.files.length} ready`,
      state: activeCase.files.length === 0 ? "pending" : pendingFilesCount > 0 ? "warn" : "done",
      targetTab: "EVIDENCE",
    },
    {
      id: "money",
      label: isTa ? "பணப் பாதை" : "Money Trail",
      detail:
        financialRecordCount > 0
          ? isTa ? `${activeFinancialModel.kpis.accountsInvolved} கணக்குகள்` : `${activeFinancialModel.kpis.accountsInvolved} accounts`
          : isTa ? "பதிவேற்றவும்" : "Not uploaded",
      state: financialRecordCount > 0 ? "done" : "pending",
      targetTab: "FINANCIAL",
    },
    {
      id: "replies",
      label: isTa ? "வங்கி பதில்கள்" : "Bank Replies",
      detail:
        activePendingBankReplies > 0
          ? isTa ? `${activePendingBankReplies} நிலுவையில்` : `${activePendingBankReplies} pending`
          : isTa ? "நிலுவை இல்லை" : "Up to date",
      state: activePendingBankReplies > 0 ? "warn" : "done",
      targetTab: "FINANCIAL",
    },
    {
      id: "report",
      label: isTa ? "அறிவிப்பு & அறிக்கை" : "Notices & Report",
      detail:
        activeCaseDraftCount > 0
          ? isTa ? `${activeCaseDraftCount} வரைவுகள்` : `${activeCaseDraftCount} draft(s)`
          : isTa ? "அறிக்கை தயார்" : "Ready to export",
      state: activeCaseDraftCount > 0 || approvedStepsCount > 0 ? "done" : "pending",
      targetTab: activeCaseDraftCount > 0 ? "REPORT" : "COWORK",
    },
  ];

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[var(--bg)] text-[var(--text-primary)]">
      {/* ==================== FIXED TOP NAVIGATION SHELL ==================== */}
      <div className="sticky top-0 z-30">
        {/* Fixed Primary Top Navbar with Brand + Simplified 5-Step Tabs + Session Controls */}
        <div className="k-topnav">
          {/* Left: Mobile Drawer Button + Home Brand Button */}
          <div className="k-topnav-brand">
            <button
              type="button"
              className="rounded-md p-2 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] lg:hidden"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open cases sidebar"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigateToTab("DASHBOARD")}
              title="Go to All Cases Dashboard"
              className="flex min-w-0 items-center gap-2.5 rounded-lg py-1 pr-1 text-left transition hover:opacity-85"
            >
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
            </button>
          </div>

          {/* Center: Simplified 5-Destination Workspace Navigation */}
          <nav className="k-topnav-tabs" aria-label="Main navigation" data-tour="primary-nav">
            {primaryNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeNavGroup === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={`${item.label} · ${item.ta}`}
                  aria-current={active ? "page" : undefined}
                  onClick={item.onClick}
                  className={`k-topnav-tab ${active ? "active" : ""}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span
                      className={`k-nav-pill ${
                        item.badgeTone === "warn" ? "k-nav-pill-warn" : "k-nav-pill-info"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Clean 2-Control Area (Help Page + Officer Account Menu) */}
          <div className="k-topnav-actions" data-tour="right-controls">
            <button
              type="button"
              title="Help Center & Guided Tour · உதவி மையம்"
              aria-label="Open Help Center"
              aria-current={activeNavGroup === "HELP" ? "page" : undefined}
              onClick={() => navigateToTab("HELP")}
              className={`k-audit-btn ${activeNavGroup === "HELP" ? "active" : ""}`}
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{isTa ? "உதவி" : "Help"}</span>
            </button>

            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                aria-label="Open officer account and system menu"
                title={`${user.displayName} (${user.role === "IO" ? "Investigating Officer" : "System Admin"}) — Switch role, Language, Text Size, Audit, Theme, Lock & Sign Out`}
                onClick={() => setAccountMenuOpen((open) => !open)}
                className={`k-account-pill ${user.role === "ADMIN" ? "is-admin" : ""} ${
                  accountMenuOpen || activeNavGroup === "AUDIT" ? "active" : ""
                }`}
              >
                <span className="k-account-avatar" aria-hidden="true">
                  {user.displayName
                    .split(" ")
                    .map((p) => p[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <span className="hidden text-left leading-tight sm:block">
                  <span className="block text-[11.5px] font-bold text-[var(--text-primary)]">
                    {user.role === "IO" ? (isTa ? "அதிகாரி" : "Officer") : (isTa ? "நிர்வாகி" : "Admin")}
                  </span>
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform ${
                    accountMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  aria-label="Officer account and system menu"
                  className="k-account-menu"
                >
                  {/* Officer Identity */}
                  <div className="border-b border-[var(--border)] px-3.5 py-3">
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      {user.displayName}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {user.station}
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                      Badge: {user.badgeId}
                    </div>
                  </div>

                  {/* Role Switcher */}
                  <div className="border-b border-[var(--border)] px-3.5 py-2.5">
                    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Active Mode
                    </div>
                    <SegmentedControl
                      ariaLabel="Switch active role"
                      size="sm"
                      value={user.role}
                      onChange={handleRoleSwitch}
                      options={[
                        { value: "IO", label: "Officer" },
                        { value: "ADMIN", label: "Admin" },
                      ]}
                    />
                    <p className="mt-1.5 text-[10.5px] text-[var(--text-muted)]">
                      {user.role === "IO"
                        ? "Full access to investigate cases & draft notices."
                        : "Admin access to download activity logs & privacy exports."}
                    </p>
                  </div>

                  {/* Guided Tour, Entity Finder, Help & System Audit */}
                  <div className="border-b border-[var(--border)] p-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setShowEntityFinder(true);
                      }}
                      className="k-account-menu-item"
                    >
                      <Search className="h-3.5 w-3.5 text-[var(--info)]" />
                      <span>{isTa ? "எண் / கணக்கு தேடு (Ctrl+K)" : "Find Phone / Account (Ctrl+K)"}</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={startGuidedTour}
                      className="k-account-menu-item"
                    >
                      <Play className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>{isTa ? "வழிகாட்டி சுற்றுலா (7 படிகள்)" : "Start Guided Tour (7 Steps)"}</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigateToTab("HELP")}
                      className={`k-account-menu-item ${activeNavGroup === "HELP" ? "active" : ""}`}
                    >
                      <HelpCircle className="h-3.5 w-3.5 text-[var(--info)]" />
                      <span>{isTa ? "உதவி மையம் & விளக்கம்" : "Help Center & Glossary"}</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigateToTab("AUDIT")}
                      className={`k-account-menu-item ${activeNavGroup === "AUDIT" ? "active" : ""}`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--ok)]" />
                      <span>{isTa ? "தணிக்கை பதிவு & அமைப்புகள்" : "System Audit & Settings"}</span>
                    </button>
                  </div>

                  {/* Display Preferences: Language, Text Size & Theme */}
                  <div className="space-y-2.5 border-b border-[var(--border)] px-3.5 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {isTa ? "மொழி" : "Language"}
                      </span>
                      <SegmentedControl
                        ariaLabel="Interface language"
                        size="sm"
                        value={uiLang}
                        onChange={handleChangeUiLang}
                        options={[
                          { value: "en", label: "EN" },
                          { value: "ta", label: "தமிழ்" },
                        ]}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {isTa ? "எழுத்து அளவு" : "Text Size"}
                      </span>
                      <SegmentedControl
                        ariaLabel="Text size"
                        size="sm"
                        value={textScale}
                        onChange={handleChangeTextScale}
                        options={[
                          { value: "normal", label: isTa ? "சாதாரண" : "Normal" },
                          { value: "large", label: isTa ? "பெரியது" : "Large" },
                        ]}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {isTa ? "தோற்றம்" : "Theme"}
                      </span>
                      <ThemeToggle />
                    </div>
                  </div>

                  {/* Session Controls */}
                  <div className="p-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        setIsLocked(true);
                        appendAudit({
                          action: "SCREEN_LOCK",
                          details: "Officer manually locked application screen (FR-1.4).",
                        });
                      }}
                      className="k-account-menu-item"
                    >
                      <Lock className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>Lock Screen</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        appendAudit({ action: "LOGOUT", details: `Logged out ${user.username}.` });
                        setUser(null);
                      }}
                      className="k-account-menu-item k-account-menu-danger"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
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
          data-tour="cases-sidebar"
          className={`sidebar ${sidebarCollapsed ? "collapsed" : ""} ${
            mobileNavOpen ? "mobile-open" : ""
          } lg:sticky lg:top-[var(--topnav-h)] lg:h-[calc(100dvh-var(--topnav-h))]`}
        >
          {/* Left Navbar Header: Cases */}
          <div className="sidebar-head flex items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-3">
            <div className="brand-copy flex min-w-0 items-center gap-2">
              <Briefcase className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-primary)]">
                {isTa ? "வழக்குகள்" : "Cases"}
              </span>
              <span className="k-badge font-mono !px-1.5 !py-0 !text-[10px]">
                {cases.length}
              </span>
            </div>

            <div className="flex items-center gap-1">
              {user.role === "IO" && !sidebarCollapsed && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    setShowNewCaseModal(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2 py-1 text-[10.5px] font-semibold text-[var(--accent)] transition hover:opacity-85"
                >
                  <Plus className="h-3 w-3" /> {isTa ? "புதிய வழக்கு" : "New Case"}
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
              <button
                type="button"
                data-tip="All Cases Overview"
                aria-current={isMultiCaseDashboard ? "page" : undefined}
                onClick={() => {
                  navigateToTab("DASHBOARD");
                  setMobileNavOpen(false);
                }}
                className={`nav-item !h-10 !w-10 !justify-center !p-0 ${
                  isMultiCaseDashboard ? "active" : ""
                }`}
                aria-label="All Cases Overview"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                data-tip="Find Phone / Account / Wallet"
                onClick={() => {
                  setMobileNavOpen(false);
                  setShowEntityFinder(true);
                }}
                className="nav-item !h-10 !w-10 !justify-center !p-0"
                aria-label="Find Phone, Account, or Wallet"
              >
                <Search className="h-4 w-4" />
              </button>
              <span className="h-px w-7 bg-[var(--border)]" />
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
                  onClick={() => {
                    setMobileNavOpen(false);
                    setShowNewCaseModal(true);
                  }}
                  className="nav-item mt-1 !h-9 !w-9 !justify-center border border-dashed border-[var(--border-strong)] !p-0 text-[var(--accent)]"
                  aria-label="Create new case"
                >
                  <Plus className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <div className="case-copy flex-1 space-y-1.5 overflow-y-auto p-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setShowEntityFinder(true);
                }}
                className="mb-1.5 flex w-full items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-left text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Search className="h-3.5 w-3.5 shrink-0 text-[var(--info)]" />
                  <span className="truncate">{isTa ? "எண் / கணக்கு தேடு..." : "Find Phone / Account..."}</span>
                </span>
                <kbd className="hidden rounded border border-[var(--border)] bg-[var(--surface-inset)] px-1 font-mono text-[9.5px] text-[var(--text-muted)] lg:inline">
                  Ctrl+K
                </kbd>
              </button>
              <button
                type="button"
                aria-current={isMultiCaseDashboard ? "page" : undefined}
                onClick={() => {
                  navigateToTab("DASHBOARD");
                  setMobileNavOpen(false);
                }}
                className={`mb-2 flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-semibold transition ${
                  isMultiCaseDashboard
                    ? "border-[var(--accent)]/60 bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface-inset)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                  {isTa ? "அனைத்து வழக்குகள்" : "All Cases Overview"}
                </span>
                <span className="font-mono text-[10px] opacity-80">{cases.length}</span>
              </button>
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
                  {user.badgeId} · {user.role === "IO" ? "Investigating Officer" : "System Admin"}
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
                ariaLabel="Active user role"
                size="sm"
                value={user.role}
                onChange={handleRoleSwitch}
                options={[
                  { value: "IO", label: "Officer" },
                  { value: "ADMIN", label: "Admin" },
                ]}
              />
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="workspace-main">
          {/* First-Time Welcome Tour Prompt */}
          {showWelcomeTourBanner && tourStepIndex === null && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] bg-[var(--accent-soft)] px-4 py-2.5 text-xs sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <div className="min-w-0">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {isTa
                      ? "முதல் முறையாக பயன்படுத்துகிறீர்களா? 1 நிமிட வழிகாட்டி சுற்றுலாவைத் தொடங்குங்கள்."
                      : "First time here? Take a quick 1-minute guided tour to see how everything works."}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="primary" icon={<Play className="h-3 w-3" />} onClick={startGuidedTour}>
                  {isTa ? "சுற்றுலா தொடங்கு" : "Start 1-Min Tour"}
                </Button>
                <Button size="sm" variant="ghost" onClick={dismissWelcomeTour}>
                  {isTa ? "பின்னர் பார்க்கலாம்" : "Maybe Later"}
                </Button>
              </div>
            </div>
          )}

          {/* Single-case dossier bar — hidden on system-wide views (All Cases, Audit & Help) */}
          {!isSystemWideView && (
            <>
            <header className="case-header">
              {/* Left: Back to All Cases + Accent rail + Case Identity */}
              <div className="case-identity">
                <button
                  type="button"
                  onClick={() => navigateToTab("DASHBOARD")}
                  className="k-back-cases-btn"
                  title="Return to All Cases Dashboard"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">{isTa ? "அனைத்து வழக்குகள்" : "All Cases"}</span>
                </button>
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

              {/* Right: Reported Loss + Copy Officer Brief + Cross-Case Links */}
              <div className="case-stat-group shrink-0">
                <div className="case-stat">
                  <span className="case-stat-label">{isTa ? "புகார் இழப்பு" : "Reported Loss"}</span>
                  <span className="case-stat-value text-[var(--accent)]">
                    {formatInr(activeCase.totalLossInr)}
                  </span>
                </div>

                <span className="hidden h-7 w-px bg-[var(--border)] sm:inline-block" />
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Copy className="h-3.5 w-3.5" />}
                  title="Copy a 5-line plain-text summary for senior officers, WhatsApp, or email"
                  onClick={handleCopySeniorBrief}
                >
                  <span className="hidden sm:inline">{isTa ? "சுருக்கம் நகலெடு" : "Copy Brief"}</span>
                  <span className="sm:hidden">{isTa ? "சுருக்கம்" : "Brief"}</span>
                </Button>

                {crossCaseMatches.length > 0 && (
                  <>
                    <span className="h-7 w-px bg-[var(--border)]" />
                    <div className="cross-link-wrap relative">
                      <button
                        type="button"
                        onClick={() => navigateToTab("ANALYTICS")}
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

            {/* Case Progress Bar ("What's Done / What's Next") */}
            <div className="k-progress-strip" aria-label="Case investigation progress">
              <span className="k-progress-heading hidden sm:inline">
                {isTa ? "வழக்கு நிலை:" : "Progress:"}
              </span>
              <div className="k-progress-items">
                {caseProgressSteps.map((step) => (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => navigateToTab(step.targetTab)}
                    className={`k-progress-pill is-${step.state}`}
                    title={`Go to ${step.label}`}
                  >
                    {step.state === "done" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--ok)]" />
                    ) : step.state === "warn" ? (
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--warn)]" />
                    ) : (
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[var(--text-muted)]" />
                    )}
                    <span className="font-semibold text-[var(--text-primary)]">{step.label}</span>
                    <span className="text-[var(--text-muted)]">· {step.detail}</span>
                  </button>
                ))}
              </div>
            </div>
            </>
          )}

          {/* Secondary Sub-Navigation for Grouped Workspaces (Investigate / Notices & Report) */}
          {(activeNavGroup === "INVESTIGATE" || activeNavGroup === "ACTIONS") && (
            <nav
              className="k-subnav"
              data-tour="sub-nav"
              aria-label={
                activeNavGroup === "INVESTIGATE"
                  ? "Investigation tools"
                  : "Notices and reports"
              }
            >
              <span className="k-subnav-label hidden sm:inline">
                {activeNavGroup === "INVESTIGATE" ? "Investigate:" : "Actions:"}
              </span>
              <div className="k-subnav-items">
                {(activeNavGroup === "INVESTIGATE" ? investigateSubTabs : actionsSubTabs).map(
                  (sub) => {
                    const Icon = sub.icon;
                    const active = activeTab === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        title={`${sub.label} · ${sub.ta}`}
                        aria-current={active ? "page" : undefined}
                        onClick={() => navigateToTab(sub.id)}
                        className={`k-subnav-tab ${active ? "active" : ""}`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{sub.label}</span>
                        {sub.meta && <span className="k-subnav-meta">{sub.meta}</span>}
                      </button>
                    );
                  }
                )}
              </div>
            </nav>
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
                onStartTour={startGuidedTour}
                onOpenEntityFinder={() => setShowEntityFinder(true)}
                uiLang={uiLang}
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
                uiLang={uiLang}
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
                  navigateToTab("COWORK");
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
                onNotify={showToast}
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
                  showToast(`Saved wallet label "${label}".`);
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
                  showToast("Watchlist alert saved.");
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
                onOpenCaseFiles={() => navigateToTab("EVIDENCE")}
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
                onOpenCaseFiles={() => navigateToTab("EVIDENCE")}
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
                  showToast("Case note saved.");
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
                  showToast(`Template "${name}" saved.`);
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
                cases={cases}
                activeCase={activeCase}
                ollamaConfig={ollamaConfig}
                onUpdateOllama={setOllamaConfig}
                onExportAudit={handleExportAudit}
                onExportAnonymizedCase={handleExportAnonymizedCase}
                onBackToCases={() => navigateToTab("DASHBOARD")}
              />
            )}

            {activeTab === "HELP" && (
              <HelpGuideView
                onStartTour={startGuidedTour}
                onNavigate={(tab) => navigateToTab(tab)}
                onBackToCases={() => navigateToTab("DASHBOARD")}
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
                    ? `Source Proof — ${inspectedCitation.fileName}${inspectedCitation.sheetName ? ` · Sheet ${inspectedCitation.sheetName}` : ""} (Row ${inspectedCitation.rowNumber})`
                    : `Original Case File — ${inspectedFile?.fileName}`}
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
                    Original File Location:{" "}
                    <span className="text-[var(--info)]">{inspectedSourceFile.readOnlyPath}</span>
                  </div>
                  <div className="mt-1 break-all text-[var(--text-secondary)]">
                    Tamper-Proof Seal (SHA-256):{" "}
                    <span className="text-[var(--ok)]">{inspectedSourceFile.sha256}</span>
                  </div>
                </div>
              )}

              {inspectedCitation && (
                <div className="k-callout k-callout-info flex-col gap-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--info)]">
                    Matching Line · {inspectedCitation.crimeNumber}
                  </div>
                  <div className="break-words font-mono text-xs text-[var(--text-primary)]">
                    {inspectedCitation.excerpt}
                  </div>
                </div>
              )}

              {inspectedSourceFile && (
                <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-inset)]">
                  <div className="border-b border-[var(--border)] px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Original Unaltered File Content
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

      {/* ==================== GLOBAL ENTITY FINDER ==================== */}
      {showEntityFinder && (
        <GlobalEntityFinderModal
          cases={cases}
          uiLang={uiLang}
          onClose={() => setShowEntityFinder(false)}
          onOpenCaseTab={(caseId, tab) => openCaseWorkspace(caseId, tab)}
          onInspectCitation={(cit) => {
            setInspectedFile(null);
            setInspectedCitation(cit);
            appendAudit({
              action: "CITATION_INSPECT",
              caseId: cit.caseId,
              sourceRef: `${cit.fileName}:Row ${cit.rowNumber}`,
              details: `Inspected proof [${cit.fileName}, Row ${cit.rowNumber}] from global search.`,
            });
          }}
        />
      )}

      {/* ==================== INTERACTIVE GUIDED TOUR ==================== */}
      {tourStepIndex !== null && (
        <GuidedTourOverlay
          stepIndex={tourStepIndex}
          onChangeStep={goToTourStep}
          onClose={() => {
            setTourStepIndex(null);
            showToast("Guided tour closed. Click Help (?) anytime to restart.");
          }}
        />
      )}

      {/* ==================== TOAST CONFIRMATION ==================== */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="k-toast"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" />
          <span className="min-w-0 flex-1 break-words">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* ==================== NEW CASE MODAL ==================== */}
      {showNewCaseModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4 sm:p-6 md:p-8"
          onClick={() => setShowNewCaseModal(false)}
        >
          <div
            className="k-panel k-modal-dialog k-modal-dialog-md flex max-h-[calc(100dvh-2rem)] w-full max-w-lg min-w-0 flex-col overflow-hidden rounded-2xl shadow-2xl sm:max-h-[calc(100dvh-4rem)] md:max-h-[calc(100dvh-5rem)]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-case-title"
            data-testid="new-case-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="k-panel-head shrink-0">
              <h3 id="new-case-title" className="text-sm font-bold text-[var(--text-primary)]">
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
            <form onSubmit={handleCreateCase} className="flex min-h-0 flex-1 flex-col">
              <div className="grid min-h-0 flex-1 gap-3 overflow-x-hidden overflow-y-auto px-5 py-4 text-xs sm:grid-cols-2 sm:px-6 sm:py-5">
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
                  Case Files Folder (Read-Only)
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
              </div>
              <div className="flex shrink-0 justify-end gap-2 border-t border-[var(--border)] px-5 py-4 sm:px-6 sm:py-5">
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
