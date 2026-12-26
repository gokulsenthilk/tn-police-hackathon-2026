export type UserRole = "IO" | "ADMIN";

export interface UserAccount {
  username: string;
  displayName: string;
  badgeId: string;
  role: UserRole;
  station: string;
  district: string;
  passwordHash: string;
}

export type EvidenceRecordType =
  | "CDR"
  | "IPDR"
  | "CAF"
  | "BANK"
  | "NCRP_TRAIL"
  | "CRYPTO"
  | "FIR_NOTES"
  | "SCANNED_PDF"
  | "UNSUPPORTED";

export type HoldStatus =
  | "NONE"
  | "HOLD_REQUESTED"
  | "PARTIAL_HOLD"
  | "FROZEN"
  | "RELEASED"
  | "PENDING_RESPONSE";

export type MoneyTrailMode =
  | "IMPS"
  | "NEFT"
  | "RTGS"
  | "UPI"
  | "ATM"
  | "CASH"
  | "POS"
  | "OTHER";

export type WorkbenchField =
  | "acknowledgementNo"
  | "crimeNo"
  | "layer"
  | "sourceAccount"
  | "sourceHolder"
  | "sourceBank"
  | "sourceIfsc"
  | "beneficiaryAccount"
  | "accountHolder"
  | "bankName"
  | "ifsc"
  | "transactionId"
  | "amount"
  | "dateTime"
  | "mode"
  | "holdStatus"
  | "amountHeld"
  | "bankResponse"
  | "balance";

export type ColumnMapping = Record<WorkbenchField, string>;

export interface NcrpTrailRow {
  caseId: string;
  fileId: string;
  fileName: string;
  sheetName: string;
  rowNumber: number;
  acknowledgementNo: string;
  crimeNo: string;
  layer: number;
  sourceAccount: string;
  sourceHolder: string;
  sourceBank: string;
  sourceIfsc: string;
  beneficiaryAccount: string;
  accountHolder: string;
  bankName: string;
  ifsc: string;
  transactionId: string;
  amount: number;
  dateTime: string;
  mode: MoneyTrailMode;
  holdStatus: HoldStatus;
  amountHeld: number;
  bankResponse: string;
  balance: number;
}

export type BankRequestKind = "HOLD" | "INFO" | "TELECOM";
export type BankRequestStatus = "DRAFT" | "SENT" | "RESPONDED";

export interface BankInfoRequest {
  id: string;
  caseId: string;
  kind: BankRequestKind;
  targetLabel: string;
  accountNumber: string;
  bankName: string;
  ifsc: string;
  status: BankRequestStatus;
  approvingOfficer: string;
  dateSent: string;
  responseReceived: string;
  amountHeld: number;
  holdStatus: HoldStatus;
  notes: string;
  draftNotice: string;
  createdAt: string;
  updatedAt: string;
}

export type EvidenceFileStatus =
  | "READY"
  | "PARSED"
  | "NEEDS_OCR"
  | "OCR_COMPLETE"
  | "UNSUPPORTED"
  | "ERROR";

export interface RejectedRow {
  rowNumber: number;
  reason: string;
  rawSnippet: string;
}

export interface EvidenceFile {
  id: string;
  caseId: string;
  fileName: string;
  extension: string;
  sizeBytes: number;
  sha256: string;
  detectedType: EvidenceRecordType;
  assignedType: EvidenceRecordType;
  status: EvidenceFileStatus;
  ingestedAt: string;
  readOnlyPath: string;
  rawContent: string;
  rowsRead: number;
  rowsRejected: RejectedRow[];
  warnings: string[];
  ocrConfidence?: number;
  ocrReviewed?: boolean;
  ocrExtractedText?: string;
  sheetName?: string;
  excelSheets?: string[];
  excelHeaders?: string[];
  excelPreview?: string[][];
  columnMapping?: ColumnMapping;
  workbookBase64?: string;
}

export interface CdrRow {
  caseId: string;
  fileId: string;
  fileName: string;
  rowNumber: number;
  callingNumber: string;
  calledNumber: string;
  dateTime: string;
  durationSec: number;
  callType: "VOICE_OUT" | "VOICE_IN" | "SMS_OUT" | "SMS_IN" | "CALL_FWD";
  imei: string;
  imsi: string;
  cellId: string;
  towerLocation: string;
}

export interface IpdrRow {
  caseId: string;
  fileId: string;
  fileName: string;
  rowNumber: number;
  subscriberNumber: string;
  sourceIp: string;
  sourcePort: number;
  destIp: string;
  destPort: number;
  publicNatIp: string;
  sessionStart: string;
  sessionEnd: string;
  dataVolumeKb: number;
  protocol: string;
}

export interface CafRow {
  caseId: string;
  fileId: string;
  fileName: string;
  rowNumber: number;
  mobileNumber: string;
  subscriberName: string;
  fatherOrSpouseName: string;
  dob: string;
  address: string;
  idType: string;
  idNumber: string;
  simIccid: string;
  imeiAtActivation: string;
  activationDate: string;
  operator: string;
  circle: string;
}

export interface BankRow {
  caseId: string;
  fileId: string;
  fileName: string;
  rowNumber: number;
  accountNumber: string;
  bankName: string;
  accountHolder: string;
  dateTime: string;
  narration: string;
  debit: number;
  credit: number;
  balance: number;
  mode: "IMPS" | "NEFT" | "RTGS" | "UPI" | "ATM" | "POS";
  counterparty: string;
  referenceNo: string;
}

export type CryptoNetwork = "TRON_TRC20" | "ETH_ERC20" | "BTC" | "OTHER";
export type WalletRole =
  | "ORIGIN"
  | "MULE"
  | "INTERMEDIATE_HOP"
  | "EXCHANGE_DEPOSIT"
  | "UNKNOWN";

export type WalletAlertKind = "THRESHOLD" | "OUTBOUND";

export interface WalletWatchAlert {
  id: string;
  caseId: string;
  address: string;
  kind: WalletAlertKind;
  thresholdAmount: number | null;
  note: string;
  createdAt: string;
  createdBy: string;
  active: boolean;
}

export interface CryptoTxRow {
  caseId: string;
  fileId: string;
  fileName: string;
  sheetName: string;
  rowNumber: number;
  txHash: string;
  timestamp: string;
  network: CryptoNetwork;
  fromWallet: string;
  toWallet: string;
  token: string;
  amount: number;
  amountInr: number | null;
  networkFee: number;
  feeToken: string;
  fromRole: WalletRole;
  toRole: WalletRole;
  exchange: string;
}

export interface NoteRow {
  caseId: string;
  fileId: string;
  fileName: string;
  rowNumber: number;
  text: string;
  isOcr?: boolean;
  ocrConfidence?: number;
}

export interface ParsedCaseData {
  cdr: CdrRow[];
  ipdr: IpdrRow[];
  caf: CafRow[];
  bank: BankRow[];
  notes: NoteRow[];
  ncrp: NcrpTrailRow[];
  crypto: CryptoTxRow[];
}

export interface Citation {
  id: string;
  caseId: string;
  crimeNumber: string;
  fileName: string;
  rowNumber: number;
  recordType: EvidenceRecordType;
  excerpt: string;
  fileSha256: string;
  sheetName?: string;
  isCrossCase?: boolean;
  isOcr?: boolean;
  ocrConfidence?: number;
}

export interface ChatMessage {
  id: string;
  caseId: string;
  role: "user" | "assistant";
  language: "en" | "ta" | "mixed";
  content: string;
  citations: Citation[];
  timestamp: string;
  modelVersion: string;
  isLegalAdvisory?: boolean;
  suggestedDocType?: DocTemplateType;
}

export interface InvestigativeStep {
  id: string;
  title: string;
  titleTa: string;
  category: "TELECOM" | "BANKING" | "FIELD" | "FORENSICS";
  priority: "CRITICAL" | "HIGH" | "MEDIUM";
  finding: string;
  citation: Citation;
  approved: boolean;
  approvedBy?: string;
  approvedAt?: string;
}

export interface LegalProvision {
  act: string;
  section: string;
  title: string;
  applicability: string;
  supportingFacts: string;
  citations: Citation[];
}

export type DocTemplateType =
  | "INVESTIGATION_REPORT"
  | "TELECOM_NOTICE_94_BNSS"
  | "BANK_FREEZE_NOTICE_94_BNSS"
  | "EMAIL_DRAFT";

export interface DocTemplate {
  id: string;
  name: string;
  type: DocTemplateType;
  description: string;
  bodyTemplate: string;
  createdBy: string;
  createdAt: string;
}

export interface GeneratedDocument {
  id: string;
  caseId: string;
  crimeNumber: string;
  type: DocTemplateType;
  title: string;
  version: number;
  author: string;
  createdAt: string;
  sha256: string;
  outputPath: string;
  content: string;
  sourceFiles: { fileName: string; sha256: string }[];
  modelVersion: string;
  format: "REPORT_OR_LETTER" | "EMAIL_PLAIN_TEXT";
}

export interface CaseMemoryNote {
  id: string;
  caseId: string;
  author: string;
  createdAt: string;
  text: string;
  tag: "LEAD" | "VERIFIED" | "GAP" | "SUPERVISOR_NOTE";
}

export interface CrossCaseMatch {
  entityType: "PHONE" | "IMEI" | "BANK_ACCOUNT" | "IP_ADDRESS" | "UPI_ID";
  entityValue: string;
  occurrences: {
    caseId: string;
    crimeNumber: string;
    caseTitle: string;
    fileName: string;
    rowNumber: number;
    context: string;
  }[];
}

export interface AuditLogEntry {
  id: string;
  sequence: number;
  timestamp: string;
  username: string;
  role: UserRole;
  workstation: string;
  action:
    | "LOGIN"
    | "LOGOUT"
    | "ROLE_SWITCH"
    | "SCREEN_LOCK"
    | "CASE_CREATE"
    | "CASE_ACCESS"
    | "FOLDER_SCAN"
    | "FILE_PARSE"
    | "OCR_RUN"
    | "CHAT_QUERY"
    | "CITATION_INSPECT"
    | "STEP_APPROVE"
    | "LEGAL_REQUEST"
    | "DOC_GENERATE"
    | "AUDIT_EXPORT"
    | "ANONYMIZED_EXPORT"
    | "RBAC_DENIED"
    | "EXCEL_MAP"
    | "BANK_REQUEST"
    | "WALLET_INSPECT"
    | "WALLET_ENTITY_EDIT"
    | "WALLET_ALERT"
    | "WALLET_TRACE"
    | "WALLET_VISUALIZE"
    | "WALLET_EXPORT";
  caseId?: string;
  sourceRef?: string;
  modelVersion?: string;
  details: string;
  prevHash: string;
  entryHash: string;
}

export interface InvestigationCase {
  id: string;
  crimeNumber: string;
  ncrpId: string;
  investigator: string;
  title: string;
  titleTa: string;
  incidentDate: string;
  station: string;
  district: string;
  status: "ACTIVE" | "UNDER_REVIEW" | "CHARGESHEET_PREP";
  totalLossInr: number;
  complainantName: string;
  description: string;
  assignedFolder: string;
  outputFolder: string;
  lastActivity: string;
  files: EvidenceFile[];
  parsed: ParsedCaseData;
}

export interface OllamaConfig {
  enabled: boolean;
  endpoint: string;
  modelName: string;
  modelVersion: string;
  modelSha256: string;
  minHardwareSpec: string;
}
