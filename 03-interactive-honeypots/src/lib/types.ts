export type PlatformType =
  | "Telegram"
  | "WhatsApp"
  | "Instagram"
  | "Facebook Messenger"
  | "X"
  | "E-Commerce";

export type ConnectorMode = "SIMULATED_TEST_HARNESS" | "LIVE_API_READY" | "PENDING_APPROVAL" | "RESTRICTED";

export type IntegrationStatus = "Connected (Test Harness)" | "Live Connected" | "Pending Approval" | "Restricted" | "Error";

export type ConversationStatus = "Pending Approval" | "Active" | "Paused" | "Officer Takeover" | "Completed" | "Terminated";

export type FraudCategory =
  | "Fraudulent E-Commerce"
  | "Online Investment & Trading Fraud"
  | "Task-Based Scam"
  | "Fake Employment & Recruitment"
  | "Customer-Care Impersonation"
  | "Loan & Financial-Service Fraud";

export type IndicatorType =
  | "phone"
  | "upi"
  | "bank_account"
  | "ifsc"
  | "crypto_wallet"
  | "email"
  | "domain_url"
  | "handle"
  | "alias"
  | "location"
  | "qr_payload";

export type VerificationState = "Pending" | "Accepted" | "Rejected";

export interface PlatformConnector {
  id: string;
  platform: PlatformType;
  accountLabel: string;
  accountHandle: string;
  mode: ConnectorMode;
  status: IntegrationStatus;
  webhookPath?: string;
  apiSpec: string;
  supportedOps: string[];
  limitations: string;
  lastHeartbeat: string;
  messagesProcessed: number;
}

export interface CaseRecord {
  id: string;
  caseRef: string;
  title: string;
  fraudCategory: FraudCategory;
  leadIdentifier: string;
  platform: PlatformType;
  websiteUrl?: string;
  background: string;
  priorIntelRef?: string;
  engagementObjective: string;
  permittedScope: string;
  approvedByOfficer: string;
  approvedAt: string;
  status: "Open" | "Active Engagement" | "Escalated" | "Closed";
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  sender: "suspect" | "agent_persona" | "officer_manual" | "system";
  senderLabel: string;
  text: string;
  timestamp: string;
  platformMessageId: string;
  deliveryStatus: "delivered" | "received" | "failed" | "logged";
  /** AI reasoning & non-entrapment compliance note — stored separately from original message text */
  aiAnnotation?: {
    agentName: string;
    intent: string;
    adaptationReason: string;
    nonEntrapmentCheck: "PASS" | "ESCALATED";
    extractedCount: number;
  };
}

export interface ExtractedIndicator {
  id: string;
  caseRef: string;
  conversationId?: string;
  sourceMessageId?: string;
  sourceExcerpt: string;
  sourcePlatform: PlatformType;
  sourceAccount: string;
  type: IndicatorType;
  value: string;
  confidence: number;
  extractedAt: string;
  extractedBy: "Agent 3 (Intelligence Extraction)" | "Agent 2 (Adaptive E-Commerce)";
  verification: VerificationState;
  officerNote?: string;
}

export interface Conversation {
  id: string;
  caseRef: string;
  platform: PlatformType;
  suspectHandle: string;
  suspectDisplayName: string;
  personaName: string;
  personaBackstory: string;
  status: ConversationStatus;
  fraudCategory: FraudCategory;
  engagementScope: string;
  approvedBy: string;
  startedAt: string;
  lastActivityAt: string;
  askedTopics: string[];
  contradictions: string[];
  escalationAlert?: string;
  messages: ChatMessage[];
}

export interface CorrelationLink {
  id: string;
  sourceAccount: string;
  sourcePlatform: PlatformType;
  targetAccount: string;
  targetPlatform: PlatformType;
  sharedIndicatorType: IndicatorType;
  sharedIndicatorValue: string;
  confidence: number;
  rationale: string;
  verification: VerificationState;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface SuspectProfile {
  id: string;
  dossierCode: string;
  primaryAlias: string;
  knownAliases: string[];
  caseRefs: string[];
  platforms: { platform: PlatformType; handle: string }[];
  fraudCategories: FraudCategory[];
  confidenceScore: number;
  ttpTags: string[];
  claimedLocations: string[];
  contradictions: string[];
  unresolvedQuestions: string[];
  keyFindings: string[];
  recommendedFollowUp: string[];
  indicatorIds: string[];
  verificationStatus: VerificationState;
  officerRemarks: string;
  updatedAt: string;
}

export interface EcommerceInspectionStep {
  stepNumber: number;
  phase: "Discovery" | "Navigation" | "Interface Detection" | "Passive Extraction" | "Safety Guard";
  action: string;
  selectorOrMechanism: string;
  finding: string;
  timestamp: string;
}

export interface EcommerceInspectionRun {
  id: string;
  storeId: "store-a" | "store-b";
  storeName: string;
  storeUrl: string;
  layoutType: string;
  caseRef: string;
  status: "Completed" | "Running" | "Halted (Auth/CAPTCHA)";
  startedAt: string;
  completedAt: string;
  detectedInterfaces: string[];
  steps: EcommerceInspectionStep[];
  extractedIndicators: ExtractedIndicator[];
  safetyChecks: {
    noPaymentExecuted: boolean;
    noRealPiiSubmitted: boolean;
    noCaptchaBypassed: boolean;
    passiveDomOnly: boolean;
  };
  pageSnapshotHash: string;
}

export interface AuditEntry {
  id: string;
  sequence: number;
  timestamp: string;
  actor: string;
  actorType: "AI_AGENT" | "OFFICER" | "SYSTEM";
  action: string;
  target: string;
  details: string;
  prevHash: string;
  entryHash: string;
}

export interface EvidenceExportBundle {
  watermark: "DRAFT — INVESTIGATIVE INTELLIGENCE ONLY";
  exportedAt: string;
  exportedBy: string;
  caseRef: string;
  dossierCode: string;
  sha256: string;
  payload: Record<string, unknown>;
}
