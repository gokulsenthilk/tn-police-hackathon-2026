export type IntelStatus =
  | "New"
  | "Previously Reported"
  | "Blacklisted"
  | "Under Monitoring"
  | "Previously Actioned"
  | "Whitelisted";

export type BlacklistVerdict =
  | "Confirmed Blacklisted"
  | "Reported"
  | "Suspected"
  | "Not Found"
  | "Unknown";

export type RiskLevel = "Low" | "Medium" | "High" | "Critical";

export type VerificationState = "Pending" | "Confirmed" | "Rejected";

export type IndicatorType =
  | "url"
  | "domain"
  | "upi"
  | "phone"
  | "email"
  | "telegram"
  | "whatsapp"
  | "instagram"
  | "facebook"
  | "handle"
  | "payment_link";

export type InspectionFailure =
  | "captcha"
  | "geo_block"
  | "expired"
  | "dns_failure"
  | "timeout"
  | "login_required"
  | "access_denied"
  | "unavailable";

export type FraudCategory =
  | "Phishing website"
  | "Fake website"
  | "Impersonation website"
  | "Fake government website"
  | "Fake banking/financial website"
  | "Fake investment/trading website"
  | "Fake loan website"
  | "Fake job/recruitment website"
  | "Fake e-commerce/shopping website"
  | "Fake customer-care/support website"
  | "Fake service-provider website"
  | "Fake social-media/login page"
  | "Malware/malicious download website"
  | "Scam/fraud landing page"
  | "Gambling/betting-related website"
  | "Illegal content website"
  | "Fraudulent payment website"
  | "Cryptocurrency/virtual-asset scam website"
  | "Other cyber-fraud website"
  | "Suspicious website – category undetermined"
  | "Benign/legitimate website"
  | "Requires Further Examination";

export interface Complaint {
  id: string;
  complaintId: string;
  reportedOn: string;
  district: string;
  category: string;
  crimeAdditionalInfo: string;
  suspectName: string;
  suspectDetails: string;
  amountInr: number;
  source: "sample" | "upload";
  rowNumber: number;
  rowHash: string;
}

export interface RejectedRow {
  rowNumber: number;
  reason: string;
  raw: Record<string, string>;
}

export interface DuplicateRow {
  rowNumber: number;
  complaintId: string;
  reason: string;
}

export interface IntakeBatch {
  id: string;
  filename: string;
  fileSha256: string;
  ingestedAt: string;
  source: "sample" | "upload";
  accepted: Complaint[];
  rejected: RejectedRow[];
  duplicates: DuplicateRow[];
}

export interface ExtractedIndicator {
  id: string;
  type: IndicatorType;
  value: string;
  normalized: string;
  complaintId: string;
  field: "crimeAdditionalInfo" | "suspectDetails";
  spanStart: number;
  spanEnd: number;
  spanText: string;
}

export interface CorrelationHit {
  indicatorId: string;
  value: string;
  type: IndicatorType;
  status: IntelStatus;
  matchBasis: string;
  relatedTo?: string;
  intelSource?: string;
}

export interface RedirectHop {
  url: string;
  status: number;
}

export interface SnapshotPreview {
  title: string;
  headline: string;
  claims: string[];
  elements: string[];
  visibleText: string;
  brand: string;
  accent: string;
}

export interface InspectionResult {
  originalUrl: string;
  finalUrl: string;
  redirectChain: RedirectHop[];
  httpStatus: number | null;
  capturedAt: string;
  evidenceHash: string;
  pageTitle: string;
  snapshot: SnapshotPreview | null;
  failure?: InspectionFailure;
  failureDetail?: string;
  evidenceAvailable: boolean;
}

export interface BlacklistHit {
  source: string;
  listedAt: string;
  category: string;
  confidence: string;
  verdict: BlacklistVerdict;
}

export interface DomainIntel {
  domain: string;
  registrar: string;
  createdOn: string;
  expiresOn: string;
  domainAgeDays: number;
  status: string;
  abuseEmail: string;
  legalEmail: string;
  nameservers: string[];
  mx: string[];
  ip: string;
  hosting: string;
  asn: string;
  cdn: string;
  tlsIssuer: string;
  tlsValidFrom: string;
  tlsValidTo: string;
  tlsSerial: string;
  blacklist: BlacklistHit[];
  blacklistVerdict: BlacklistVerdict;
}

export interface PaymentFlagResult {
  id: string;
  name: string;
  triggered: boolean;
  explanation: string;
  weight: number;
}

export interface PaymentIntel {
  modes: string[];
  gateway: string;
  gatewayDomain: string;
  beneficiaryVisible: boolean;
  anonymous: boolean;
  suspicious: boolean;
  illegalGateway: "Yes" | "No" | "Requires Verification";
  upiIds: string[];
  qrPayload: string | null;
  qrDecoded: Record<string, string> | null;
  flags: PaymentFlagResult[];
  redFlagCount: number;
  paymentRiskPct: number;
}

export interface RiskFlagResult {
  id: string;
  name: string;
  category: "Domain & Infrastructure" | "Website Content" | "Payment" | "Intelligence Correlation";
  applicable: boolean;
  triggered: boolean;
  weight: number;
  explanation: string;
}

export interface RiskProfile {
  flags: RiskFlagResult[];
  triggeredCount: number;
  applicableCount: number;
  weightedTriggered: number;
  weightedApplicable: number;
  riskScore: number;
  redFlagPercentage: number;
  riskLevel: RiskLevel;
  aiConfidence: number;
  websiteType: FraudCategory;
  fraudType: FraudCategory;
  actionRecommended: "Monitor" | "Verify" | "Block" | "Notice" | "Other";
}

export interface OfficerReview {
  verification: VerificationState;
  decision:
    | "accept"
    | "reject"
    | "override"
    | "further"
    | "benign"
    | null;
  officerCategory: FraudCategory | null;
  confirmedFlagIds: string[];
  remarks: string;
  reviewedAt: string | null;
  reviewer: string;
}

export interface TriageRecord {
  id: string;
  complaintId: string;
  url: string;
  domain: string;
  indicators: ExtractedIndicator[];
  correlations: CorrelationHit[];
  primaryStatus: IntelStatus;
  inspection: InspectionResult;
  enrichment: DomainIntel;
  payment: PaymentIntel;
  risk: RiskProfile;
  review: OfficerReview;
  noticeId: string | null;
}

export interface ScoringRule {
  id: string;
  name: string;
  category: RiskFlagResult["category"];
  weight: number;
  enabled: boolean;
  description: string;
}

export interface PaymentRule {
  id: string;
  name: string;
  weight: number;
  enabled: boolean;
}

export interface ScoringConfig {
  rules: ScoringRule[];
  paymentRules: PaymentRule[];
  thresholds: {
    medium: number;
    high: number;
    critical: number;
  };
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  entity: string;
  detail: string;
  hash: string;
  prevHash: string;
}

export interface MonitorTarget {
  domain: string;
  recordId: string;
  lastCheckedAt: string;
  status: string;
  ip: string;
  upiIds: string[];
  redirectTarget: string;
  alerts: MonitorAlert[];
  checks: number;
}

export interface MonitorAlert {
  id: string;
  at: string;
  domain: string;
  change: string;
  severity: "info" | "warning" | "critical";
}

export interface NoticeDraft {
  id: string;
  recordId: string;
  createdAt: string;
  html: string;
  reference: string;
}

export interface GraphNode {
  id: string;
  label: string;
  kind: "domain" | "ip" | "nameserver" | "certificate" | "upi" | "redirect";
  clusterId: string;
  risk?: RiskLevel;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  relation: string;
}

export interface PatrolEvent {
  id: string;
  at: string;
  agent: string;
  level: "info" | "success" | "warn" | "error";
  message: string;
  complaintId?: string;
  recordId?: string;
}

export interface AppState {
  batch: IntakeBatch | null;
  indicators: ExtractedIndicator[];
  records: TriageRecord[];
  patrolEvents: PatrolEvent[];
  patrolRunning: boolean;
  patrolCompletedAt: string | null;
  scoring: ScoringConfig;
  audit: AuditEntry[];
  monitoring: MonitorTarget[];
  notices: NoticeDraft[];
}
