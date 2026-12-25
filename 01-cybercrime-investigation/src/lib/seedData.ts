import { SAMPLE_CRYPTO_CSV } from "./cryptoWorkbench";
import { parseEvidenceContent } from "./parser";
import {
  BankInfoRequest,
  CaseMemoryNote,
  DocTemplate,
  EvidenceFile,
  InvestigationCase,
  OllamaConfig,
  UserAccount,
} from "./types";

// Demo passwords (hashed via SHA-256 with salt "kaval-tnp-2026:"):
// io.karthik  -> "tnpolice@2026"
// admin.meena -> "admin@2026"
export const DEMO_USERS: UserAccount[] = [
  {
    username: "io.karthik",
    displayName: "Insp. Karthik Subramanian",
    badgeId: "TN-CCW-4418",
    role: "IO",
    station: "Central Cyber Crime PS, Chennai",
    district: "Chennai",
    passwordHash: "demo:tnpolice@2026",
  },
  {
    username: "admin.meena",
    displayName: "DSP Meena Sundaram",
    badgeId: "TN-CCW-1092",
    role: "ADMIN",
    station: "State Cyber Crime Wing HQ",
    district: "Chennai",
    passwordHash: "demo:admin@2026",
  },
];

export const DEFAULT_OLLAMA_CONFIG: OllamaConfig = {
  enabled: false,
  endpoint: "http://127.0.0.1:11434",
  modelName: "qwen2.5:7b-instruct-q4_K_M",
  modelVersion: "kaval-local-engine-v1.0.0 (Deterministic SQL+Citation + Optional Qwen2.5-7B-GGUF)",
  modelSha256: "e8f9a1c4b27d03f6c9a5e1d8472b6f3a0c19d4e78b5f2a3c9e0d1b4a6f8c2e10",
  minHardwareSpec:
    "CPU: 8-core x86_64 (Intel i7 / Ryzen 7) · RAM: 16 GB minimum (32 GB recommended) · Disk: 12 GB free SSD · GPU: Optional (NVIDIA 8 GB VRAM accelerates Ollama inference)",
};

export const DEFAULT_TEMPLATES: DocTemplate[] = [
  {
    id: "tpl-inv-report",
    name: "TN Police Investigation Summary Report",
    type: "INVESTIGATION_REPORT",
    description:
      "Structured investigation report with source file SHA-256 hashes and FR-4.3 processed-extract disclaimer.",
    bodyTemplate: "STANDARD_REPORT",
    createdBy: "Insp. Karthik Subramanian",
    createdAt: "2026-12-10 10:15:00 IST",
  },
  {
    id: "tpl-94-telecom",
    name: "Section 94 BNSS Telecom CDR / CAF / IPDR Requisition",
    type: "TELECOM_NOTICE_94_BNSS",
    description:
      "Official notice to Telecom Nodal Officer (Airtel / Jio / Vi) for CDR, CAF, Tower Dump, and IPDR preservation.",
    bodyTemplate: "STANDARD_TELECOM_94",
    createdBy: "Insp. Karthik Subramanian",
    createdAt: "2026-12-10 10:20:00 IST",
  },
  {
    id: "tpl-94-bank",
    name: "Section 94 & 106 BNSS Bank Freeze & KYC Requisition",
    type: "BANK_FREEZE_NOTICE_94_BNSS",
    description:
      "Official notice to Bank Nodal Officer to debit-freeze suspected mule account and furnish KYC + trail.",
    bodyTemplate: "STANDARD_BANK_94",
    createdBy: "Insp. Karthik Subramanian",
    createdAt: "2026-12-10 10:25:00 IST",
  },
  {
    id: "tpl-email-draft",
    name: "Nodal Officer Official Email Draft (Plain Text)",
    type: "EMAIL_DRAFT",
    description:
      "Plain-text email draft for the IO to copy and send via official @tnpolice.gov.in mail client (FR-12.5).",
    bodyTemplate: "STANDARD_EMAIL",
    createdBy: "Insp. Karthik Subramanian",
    createdAt: "2026-12-10 10:30:00 IST",
  },
];

// ================= CASE 1: DIGITAL ARREST (CHENNAI) =================
const CDR_CASE142 = `# AIRTEL TAMIL NADU CIRCLE — CERTIFIED CDR EXTRACT (SYNTHETIC DEMO)
# Requisition Ref: TN-CCPS-CHN/2026/142-T1 | Generated: 2026-11-16 IST
calling_number,called_number,date_time,duration_sec,call_type,imei,imsi,cell_id,tower_location
+91 98401 77219,+91 94440 11822,2026-11-14 09:42:10,612,VOICE_OUT,864512059812341,404450981234501,404-45-1021-8812,T. Nagar Chennai
+91 98401 77219,+91 94440 11822,2026-11-14 10:15:33,1840,VOICE_OUT,864512059812341,404450981234501,404-45-1021-8812,T. Nagar Chennai
+91 98401 77219,+91 87544 90312,2026-11-14 11:02:05,195,VOICE_OUT,864512059812341,404450981234501,404-45-1021-8815,Guindy Industrial Estate Chennai
+91 98401 77219,+91 94440 11822,2026-11-14 11:28:40,940,VOICE_OUT,864512059812341,404450981234501,404-45-1021-8815,Guindy Industrial Estate Chennai
+91 87544 90312,+91 98401 77219,2026-11-14 11:46:12,84,VOICE_IN,867721044519822,404450981239911,404-45-1044-3109,Velachery Chennai
+91 98401 77219,+91 73580 44109,2026-11-14 12:04:55,142,CALL_FWD,864512059812341,404450981234501,404-45-1021-8815,Guindy Industrial Estate Chennai
+91 98401 77219,+91 94440 11822,2026-11-14 14:18:22,1285,VOICE_OUT,864512059812341,404450981234501,404-45-1088-5510,Tambaram Chennai
+91 98401 77219,+91 87544 90312,2026-11-14 14:52:09,66,VOICE_OUT,864512059812341,404450981234501,404-45-1088-5510,Tambaram Chennai
+91 98401 77219,+91 73580 44109,2026-11-15 02:14:38,312,VOICE_OUT,864512059812341,404450981234501,404-45-1088-5510,Tambaram Chennai
+91 98401 77219,+91 87544 90312,2026-11-15 02:36:19,218,VOICE_OUT,864512059812341,404450981234501,404-45-1088-5510,Tambaram Chennai
+91 87544 90312,+91 91760 55412,2026-11-15 03:08:44,129,VOICE_OUT,867721044519822,404450981239911,404-45-1044-3109,Velachery Chennai
,,2026-11-15 03:11:00,0,VOICE_OUT,CORRUPT_ROW_MISSING_NUMBERS,,,`;

const IPDR_CASE142 = `subscriber_number,source_ip,source_port,dest_ip,dest_port,public_nat_ip,session_start,session_end,data_volume_kb,protocol
+91 98401 77219,100.64.18.42,54120,103.178.42.19,8443,49.207.194.88,2026-11-14 09:38:00,2026-11-14 10:55:12,48210,TCP
+91 98401 77219,100.64.18.42,54908,103.178.42.19,8443,49.207.194.88,2026-11-14 11:20:10,2026-11-14 12:15:40,61440,TCP
+91 87544 90312,100.64.91.15,49812,103.178.42.19,443,49.207.199.14,2026-11-14 11:50:00,2026-11-14 12:08:19,19200,TCP
+91 98401 77219,100.64.22.104,61022,185.220.101.45,443,49.207.194.88,2026-11-15 02:10:05,2026-11-15 03:20:00,94120,UDP`;

const CAF_CASE142 = `mobile_number,subscriber_name,father_spouse,dob,address,id_type,id_number,sim_iccid,imei_at_activation,activation_date,operator,circle
+91 98401 77219,Prakash Velmurugan,S/O Velmurugan K,1994-05-18,"No 14 Pillaiyar Koil St, Guindy, Chennai 600032",Aadhaar,XXXX-XXXX-4821,8991450900112233445,864512059812341,2026-08-11,Airtel,Tamil Nadu
+91 87544 90312,Senthil Nathan M,S/O Muruganandam,1991-11-04,"Plot 22, 3rd Cross, Velachery, Chennai 600042",Voter ID,TNV4819204,8991450900112288771,867721044519822,2026-09-02,Jio,Tamil Nadu
+91 94440 11822,Dr. Ramanathan S (Complainant),S/O Sundaram,1960-03-12,"42 Luz Church Rd, Mylapore, Chennai 600004",Aadhaar,XXXX-XXXX-9012,8991450100998877665,358910091234567,2019-06-14,BSNL,Tamil Nadu`;

const BANK_CASE142 = `account_number,bank_name,account_holder,date_time,narration,debit,credit,balance,mode,counterparty,reference_no
HDFC-50200084912044,HDFC Bank,Prakash Traders (Mule A/C),2026-11-14 11:39:18,RTGS CR FROM DR RAMANATHAN S MYLAPORE,0,850000,854200,RTGS,SBI-30918471201,UTR20261114008812
HDFC-50200084912044,HDFC Bank,Prakash Traders (Mule A/C),2026-11-14 11:48:05,IMPS DR TO SENTHIL NATHAN M,500000,0,354200,IMPS,AXIS-91902004812910,IMPS631911480501
HDFC-50200084912044,HDFC Bank,Prakash Traders (Mule A/C),2026-11-14 11:51:42,IMPS DR TO ARUN KUMAR ENTERPRISES,300000,0,54200,IMPS,ICICI-004105091288,IMPS631911514209
HDFC-50200084912044,HDFC Bank,Prakash Traders (Mule A/C),2026-11-14 14:44:10,RTGS CR FROM DR RAMANATHAN S MYLAPORE,0,1000000,1054200,RTGS,SBI-30918471201,UTR20261114009941
HDFC-50200084912044,HDFC Bank,Prakash Traders (Mule A/C),2026-11-14 14:53:29,NEFT DR TO SENTHIL NATHAN M,600000,0,454200,NEFT,AXIS-91902004812910,NEFT631914532988
HDFC-50200084912044,HDFC Bank,Prakash Traders (Mule A/C),2026-11-14 14:58:11,IMPS DR TO CRYPTO P2P ESCROW,400000,0,54200,IMPS,YESB-008291044112,IMPS631914581144
HDFC-50200084912044,HDFC Bank,Prakash Traders (Mule A/C),2026-11-15 02:22:00,ATM CASH WDL TAMBARAM WEST,50000,0,4200,ATM,ATM-TBM-4012,ATM202611150222`;

const NCRP_CASE142 = `Acknowledgement No,Crime No,Layer,Source Account,Source Account Holder,Source Bank,Source IFSC,Beneficiary Account,Account Holder,Bank Name,IFSC,Transaction ID / UTR,Amount,Transaction Date/Time,Mode / Channel,Hold / Freeze Status,Amount Held,Bank Response / Reason,Balance
31911260048291,142/2026,1,SBI-30918471201,Dr. Ramanathan S,State Bank of India,SBIN0000842,HDFC-50200084912044,Prakash Traders,HDFC Bank,HDFC0001234,UTR20261114008812,850000,2026-11-14 11:39:18,RTGS,PARTIAL_HOLD,42000,Partial lien marked on residual mule balance,54200
31911260048291,142/2026,1,SBI-30918471201,Dr. Ramanathan S,State Bank of India,SBIN0000842,HDFC-50200084912044,Prakash Traders,HDFC Bank,HDFC0001234,UTR20261114009941,1000000,2026-11-14 14:44:10,RTGS,PARTIAL_HOLD,42000,Partial lien marked on residual mule balance,4200
31911260048291,142/2026,2,HDFC-50200084912044,Prakash Traders,HDFC Bank,HDFC0001234,AXIS-91902004812910,Senthil Nathan M,Axis Bank,UTIB0000456,IMPS631911480501,500000,2026-11-14 11:48:05,IMPS,FROZEN,200000,Debit freeze confirmed by Axis nodal officer,310000
31911260048291,142/2026,2,HDFC-50200084912044,Prakash Traders,HDFC Bank,HDFC0001234,ICICI-004105091288,Arun Kumar Enterprises,ICICI Bank,ICIC0000410,IMPS631911514209,300000,2026-11-14 11:51:42,IMPS,PENDING_RESPONSE,0,Hold request sent — awaiting ICICI nodal reply,300000
31911260048291,142/2026,2,HDFC-50200084912044,Prakash Traders,HDFC Bank,HDFC0001234,AXIS-91902004812910,Senthil Nathan M,Axis Bank,UTIB0000456,NEFT631914532988,600000,2026-11-14 14:53:29,NEFT,FROZEN,200000,Debit freeze confirmed by Axis nodal officer,910000
31911260048291,142/2026,2,HDFC-50200084912044,Prakash Traders,HDFC Bank,HDFC0001234,YESB-008291044112,Crypto P2P Escrow,Yes Bank,YESB0000082,IMPS631914581144,400000,2026-11-14 14:58:11,IMPS,PENDING_RESPONSE,0,No bank response within 24 hours,400000
31911260048291,142/2026,2,HDFC-50200084912044,Prakash Traders,HDFC Bank,HDFC0001234,ATM-TBM-4012,ATM Cash Withdrawal,HDFC Bank,HDFC0001234,ATM202611150222,50000,2026-11-15 02:22:00,ATM,NONE,0,Cash withdrawn at Tambaram West — CCTV preservation pending,4200
31911260048291,142/2026,3,AXIS-91902004812910,Senthil Nathan M,Axis Bank,UTIB0000456,ATM-VLCY-1188,ATM Cash Withdrawal,Axis Bank,UTIB0000456,ATM202611150418,150000,2026-11-15 04:18:22,ATM,NONE,0,Cash withdrawn at Velachery ATM after Layer-2 credit,760000
31911260048291,142/2026,3,ICICI-004105091288,Arun Kumar Enterprises,ICICI Bank,ICIC0000410,KVB-441209918833,Layer Three Traders,Karur Vysya Bank,KVBL0004412,UPI202611151102,120000,2026-11-15 11:02:40,UPI,HOLD_REQUESTED,0,Layer-3 UPI hop identified — freeze request in draft,180000`;

const FIR_CASE142 = `FIR No. 142/2026 — Central Cyber Crime PS, Chennai — Registered 15 Nov 2026
Complainant: Dr. Ramanathan S (66), Retired Surgeon, Mylapore, Chennai.
Modus Operandi: Suspects impersonated TRAI & CBI officers over WhatsApp video call from +91 98401 77219, claiming complainant's Aadhaar was linked to a Mumbai money-laundering case.
Victim was placed under "Digital Arrest" for 5 hours on 14 Nov 2026 and coerced into transferring Rs. 8,50,000 at 11:39 IST and Rs. 10,00,000 at 14:44 IST (Total Rs. 18,50,000) to HDFC Account 50200084912044 ("Prakash Traders") for "RBI verification".
Preliminary NCRP Acknowledgement No: 31911260048291. Immediate freeze requested on Layer-1 HDFC and Layer-2 Axis/ICICI accounts.`;

// ================= CASE 2: INVESTMENT MULE NETWORK (COIMBATORE) =================
const CDR_CASE189 = `calling_number,called_number,date_time,duration_sec,call_type,imei,imsi,cell_id,tower_location
+91 98401 77219,+91 98940 66211,2026-11-28 10:12:00,480,VOICE_OUT,864512059812341,404450981234501,404-45-2011-4410,RS Puram Coimbatore
+91 98401 77219,+91 90031 88420,2026-11-28 10:45:19,215,VOICE_OUT,864512059812341,404450981234501,404-45-2011-4410,RS Puram Coimbatore
+91 90031 88420,+91 98940 66211,2026-11-28 13:18:40,740,VOICE_OUT,861904055128833,404450981277120,404-45-2018-9921,Gandhipuram Coimbatore
+91 98401 77219,+91 90031 88420,2026-11-29 02:41:12,188,VOICE_OUT,864512059812341,404450981234501,404-45-2018-9921,Gandhipuram Coimbatore
+91 90031 88420,+91 98401 77219,2026-11-29 03:05:50,95,CALL_FWD,861904055128833,404450981277120,404-45-2018-9921,Gandhipuram Coimbatore`;

const IPDR_CASE189 = `subscriber_number,source_ip,source_port,dest_ip,dest_port,public_nat_ip,session_start,session_end,data_volume_kb,protocol
+91 98401 77219,100.68.44.12,51290,103.178.42.19,8443,49.207.211.62,2026-11-28 10:05:00,2026-11-28 11:30:00,52800,TCP
+91 90031 88420,100.68.71.90,48210,103.178.42.19,443,49.207.211.98,2026-11-28 13:10:00,2026-11-28 14:40:00,38400,TCP`;

const CAF_CASE189 = `mobile_number,subscriber_name,father_spouse,dob,address,id_type,id_number,sim_iccid,imei_at_activation,activation_date,operator,circle
+91 98401 77219,Prakash Velmurugan,S/O Velmurugan K,1994-05-18,"No 14 Pillaiyar Koil St, Guindy, Chennai 600032",Aadhaar,XXXX-XXXX-4821,8991450900112233445,864512059812341,2026-08-11,Airtel,Tamil Nadu
+91 90031 88420,Rajan P,S/O Periyasamy,1988-07-22,"88 Cross Cut Rd, Gandhipuram, Coimbatore 641012",PAN,ABKPR4812F,8991450900334455661,861904055128833,2026-07-19,Airtel,Tamil Nadu`;

const BANK_CASE189 = `account_number,bank_name,account_holder,date_time,narration,debit,credit,balance,mode,counterparty,reference_no
ICICI-009205004812,ICICI Bank,Rajan Enterprises (Mule A/C),2026-11-28 11:02:14,RTGS CR FROM KARTHIKEYAN TEXTILES CBE,0,1500000,1512000,RTGS,KVB-11201550000841,UTR20261128004122
ICICI-009205004812,ICICI Bank,Rajan Enterprises (Mule A/C),2026-11-28 11:11:30,IMPS DR TO HDFC-50200084912044 PRAKASH TRADERS,900000,0,612000,IMPS,HDFC-50200084912044,IMPS633311113001
ICICI-009205004812,ICICI Bank,Rajan Enterprises (Mule A/C),2026-11-28 11:15:08,UPI DR TO rajan.enterprises@okaxis,100000,0,512000,UPI,rajan.enterprises@okaxis,UPI633311150899
ICICI-009205004812,ICICI Bank,Rajan Enterprises (Mule A/C),2026-11-28 14:20:00,RTGS CR FROM KARTHIKEYAN TEXTILES CBE,0,1920000,2432000,RTGS,KVB-11201550000841,UTR20261128007781
ICICI-009205004812,ICICI Bank,Rajan Enterprises (Mule A/C),2026-11-28 14:29:45,NEFT DR TO HDFC-50200084912044 PRAKASH TRADERS,1200000,0,1232000,NEFT,HDFC-50200084912044,NEFT633314294511
ICICI-009205004812,ICICI Bank,Rajan Enterprises (Mule A/C),2026-11-29 02:50:12,IMPS DR TO SHENZHEN OTC DESK,1200000,0,32000,IMPS,IDFC-100948120991,IMPS633402501204`;

const NCRP_CASE189 = `Acknowledgement No,Crime No,Layer,Source Account,Source Account Holder,Source Bank,Source IFSC,Beneficiary Account,Account Holder,Bank Name,IFSC,Transaction ID / UTR,Amount,Transaction Date/Time,Mode / Channel,Hold / Freeze Status,Amount Held,Bank Response / Reason,Balance
31911280077120,189/2026,1,KVB-11201550000841,Karthikeyan V,Karur Vysya Bank,KVBL0001120,ICICI-009205004812,Rajan Enterprises,ICICI Bank,ICIC0000920,UTR20261128004122,1500000,2026-11-28 11:02:14,RTGS,PARTIAL_HOLD,32000,Residual balance lien marked,612000
31911280077120,189/2026,1,KVB-11201550000841,Karthikeyan V,Karur Vysya Bank,KVBL0001120,ICICI-009205004812,Rajan Enterprises,ICICI Bank,ICIC0000920,UTR20261128007781,1920000,2026-11-28 14:20:00,RTGS,PARTIAL_HOLD,32000,Residual balance lien marked,32000
31911280077120,189/2026,2,ICICI-009205004812,Rajan Enterprises,ICICI Bank,ICIC0000920,HDFC-50200084912044,Prakash Traders,HDFC Bank,HDFC0001234,IMPS633311113001,900000,2026-11-28 11:11:30,IMPS,FROZEN,180000,Cross-case mule account freeze confirmed,180000
31911280077120,189/2026,2,ICICI-009205004812,Rajan Enterprises,ICICI Bank,ICIC0000920,AXIS-RAJAN-UPI,rajan.enterprises@okaxis,Axis Bank,UTIB0000UPI,UPI633311150899,100000,2026-11-28 11:15:08,UPI,PENDING_RESPONSE,0,UPI handle freeze awaiting Axis reply,0
31911280077120,189/2026,2,ICICI-009205004812,Rajan Enterprises,ICICI Bank,ICIC0000920,HDFC-50200084912044,Prakash Traders,HDFC Bank,HDFC0001234,NEFT633314294511,1200000,2026-11-28 14:29:45,NEFT,FROZEN,180000,Cross-case mule account freeze confirmed,180000
31911280077120,189/2026,2,ICICI-009205004812,Rajan Enterprises,ICICI Bank,ICIC0000920,IDFC-100948120991,Shenzhen OTC Desk,IDFC First Bank,IDFB0001009,IMPS633402501204,1200000,2026-11-29 02:50:12,IMPS,PENDING_RESPONSE,0,No response from IDFC nodal officer,32000
31911280077120,189/2026,3,HDFC-50200084912044,Prakash Traders,HDFC Bank,HDFC0001234,ATM-CBE-2201,ATM Cash Withdrawal,HDFC Bank,HDFC0001234,ATM202611290311,80000,2026-11-29 03:11:40,ATM,NONE,0,Night ATM withdrawal at Gandhipuram,100000`;

const FIR_CASE189 = `FIR No. 189/2026 — Coimbatore City Cyber Crime PS — Registered 30 Nov 2026
Complainant: Karthikeyan V (48), Textile Exporter, RS Puram, Coimbatore.
Modus Operandi: Victim was added to a fraudulent "VIP Institutional IPO Desk" WhatsApp group and induced to install a spoofed trading APK.
Victim transferred Rs. 34,20,000 in two RTGS tranches to ICICI Account 009205004812 (Rajan Enterprises). Funds were rapidly layered within 10 minutes into HDFC-50200084912044 and UPI handle rajan.enterprises@okaxis.`;

// ================= CASE 3: UPI PHISHING RING (MADURAI) =================
const CDR_CASE204 = `calling_number,called_number,date_time,duration_sec,call_type,imei,imsi,cell_id,tower_location
+91 96772 31044,+91 94430 55102,2026-12-06 18:10:05,245,VOICE_OUT,865190041288701,404450981290044,404-45-3012-1108,Anna Nagar Madurai
+91 96772 31044,+91 94430 55102,2026-12-06 18:19:40,310,VOICE_OUT,865190041288701,404450981290044,404-45-3012-1108,Anna Nagar Madurai
+91 96772 31044,+91 90031 88420,2026-12-06 18:32:12,118,VOICE_OUT,865190041288701,404450981290044,404-45-3012-1108,Anna Nagar Madurai`;

const IPDR_CASE204 = `subscriber_number,source_ip,source_port,dest_ip,dest_port,public_nat_ip,session_start,session_end,data_volume_kb,protocol
+91 96772 31044,100.71.12.88,49102,172.67.188.41,443,49.207.224.11,2026-12-06 18:05:00,2026-12-06 18:45:00,14800,TCP`;

const CAF_CASE204 = `mobile_number,subscriber_name,father_spouse,dob,address,id_type,id_number,sim_iccid,imei_at_activation,activation_date,operator,circle
+91 96772 31044,Vigneshwaran R,S/O Ramasamy,1996-02-14,"12 Bypass Rd, Kalavasal, Madurai 625016",Aadhaar,XXXX-XXXX-7741,8991450900778899112,865190041288701,2026-10-05,Jio,Tamil Nadu`;

const BANK_CASE204 = `account_number,bank_name,account_holder,date_time,narration,debit,credit,balance,mode,counterparty,reference_no
SBI-40192837465,State Bank of India,Vigneshwaran R,2026-12-06 18:24:10,UPI CR FROM MEENAKSHI SUNDARAM MADURAI,0,245000,248100,UPI,meenakshi@oksbi,UPI634018241011
SBI-40192837465,State Bank of India,Vigneshwaran R,2026-12-06 18:27:45,UPI CR FROM MEENAKSHI SUNDARAM MADURAI,0,400000,648100,UPI,meenakshi@oksbi,UPI634018274522
SBI-40192837465,State Bank of India,Vigneshwaran R,2026-12-06 18:34:20,UPI DR TO rajan.enterprises@okaxis,500000,0,148100,UPI,rajan.enterprises@okaxis,UPI634018342088
SBI-40192837465,State Bank of India,Vigneshwaran R,2026-12-06 18:39:05,ATM CASH WDL KALAVASAL MADURAI,140000,0,8100,ATM,ATM-MDU-2219,ATM202612061839`;

const NCRP_CASE204 = `Acknowledgement No,Crime No,Layer,Source Account,Source Account Holder,Source Bank,Source IFSC,Beneficiary Account,Account Holder,Bank Name,IFSC,Transaction ID / UTR,Amount,Transaction Date/Time,Mode / Channel,Hold / Freeze Status,Amount Held,Bank Response / Reason,Balance
31912060055102,204/2026,1,meenakshi@oksbi,Meenakshi Sundaram,State Bank of India,SBIN0004410,SBI-40192837465,Vigneshwaran R,State Bank of India,SBIN0004019,UPI634018241011,245000,2026-12-06 18:24:10,UPI,PARTIAL_HOLD,8100,Residual KYC-mule balance held,248100
31912060055102,204/2026,1,meenakshi@oksbi,Meenakshi Sundaram,State Bank of India,SBIN0004410,SBI-40192837465,Vigneshwaran R,State Bank of India,SBIN0004019,UPI634018274522,400000,2026-12-06 18:27:45,UPI,PARTIAL_HOLD,8100,Residual KYC-mule balance held,8100
31912060055102,204/2026,2,SBI-40192837465,Vigneshwaran R,State Bank of India,SBIN0004019,AXIS-RAJAN-UPI,rajan.enterprises@okaxis,Axis Bank,UTIB0000UPI,UPI634018342088,500000,2026-12-06 18:34:20,UPI,PENDING_RESPONSE,0,Shared UPI handle — Axis response pending,148100
31912060055102,204/2026,2,SBI-40192837465,Vigneshwaran R,State Bank of India,SBIN0004019,ATM-MDU-2219,ATM Cash Withdrawal,State Bank of India,SBIN0004019,ATM202612061839,140000,2026-12-06 18:39:05,ATM,NONE,0,ATM cash withdrawal at Kalavasal Madurai,8100`;

function buildFile(params: {
  id: string;
  caseId: string;
  fileName: string;
  folder: string;
  recordType: EvidenceFile["detectedType"];
  rawContent: string;
  status?: EvidenceFile["status"];
  ingestedAt: string;
  ocrConfidence?: number;
}): { file: EvidenceFile; parsed: ReturnType<typeof parseEvidenceContent> } {
  const ext = params.fileName.split(".").pop()?.toLowerCase() || "txt";
  const status = params.status ?? "PARSED";
  const parsed =
    status === "PARSED"
      ? parseEvidenceContent({
          caseId: params.caseId,
          fileId: params.id,
          fileName: params.fileName,
          recordType: params.recordType,
          rawContent: params.rawContent,
        })
      : { cdr: [], ipdr: [], caf: [], bank: [], notes: [], ncrp: [], crypto: [], rowsRead: 0, rowsRejected: [], warnings: [] };

  const file: EvidenceFile = {
    id: params.id,
    caseId: params.caseId,
    fileName: params.fileName,
    extension: ext,
    sizeBytes: new TextEncoder().encode(params.rawContent).byteLength,
    sha256: "pending-sha256-hydration",
    detectedType: params.recordType,
    assignedType: params.recordType,
    status,
    ingestedAt: params.ingestedAt,
    readOnlyPath: `${params.folder}\\${params.fileName}`,
    rawContent: params.rawContent,
    rowsRead: parsed.rowsRead,
    rowsRejected: parsed.rowsRejected,
    warnings: parsed.warnings,
    ocrConfidence: params.ocrConfidence,
  };
  return { file, parsed };
}

export function createInitialCases(): InvestigationCase[] {
  // Case 1
  const c1Folder = "D:\\CyberCrime\\Cases\\Cr142_2026_DigitalArrest\\Evidence";
  const c1Files = [
    buildFile({ id: "f-142-cdr", caseId: "case-142", fileName: "CDR_Case142.csv", folder: c1Folder, recordType: "CDR", rawContent: CDR_CASE142, ingestedAt: "2026-11-16 10:05:12 IST" }),
    buildFile({ id: "f-142-ipdr", caseId: "case-142", fileName: "IPDR_Case142.csv", folder: c1Folder, recordType: "IPDR", rawContent: IPDR_CASE142, ingestedAt: "2026-11-16 10:05:14 IST" }),
    buildFile({ id: "f-142-caf", caseId: "case-142", fileName: "CAF_Case142.csv", folder: c1Folder, recordType: "CAF", rawContent: CAF_CASE142, ingestedAt: "2026-11-16 10:05:16 IST" }),
    buildFile({ id: "f-142-bank", caseId: "case-142", fileName: "Bank_HDFC_Case142.csv", folder: c1Folder, recordType: "BANK", rawContent: BANK_CASE142, ingestedAt: "2026-11-16 10:05:18 IST" }),
    buildFile({ id: "f-142-ncrp", caseId: "case-142", fileName: "NCRP_CFCFRMS_Case142.csv", folder: c1Folder, recordType: "NCRP_TRAIL", rawContent: NCRP_CASE142, ingestedAt: "2026-11-16 10:05:19 IST" }),
    buildFile({ id: "f-142-fir", caseId: "case-142", fileName: "FIR_Notes_Case142.txt", folder: c1Folder, recordType: "FIR_NOTES", rawContent: FIR_CASE142, ingestedAt: "2026-11-16 10:05:20 IST" }),
    buildFile({
      id: "f-142-scan",
      caseId: "case-142",
      fileName: "Bank_KYC_Scan_Case142.pdf",
      folder: c1Folder,
      recordType: "SCANNED_PDF",
      status: "NEEDS_OCR",
      rawContent: "[SCANNED_IMAGE_PDF_NO_TEXT_LAYER] Scanned HDFC Account Opening Form for Prakash Traders (Account 50200084912044), Introducer: Senthil Nathan M, Branch: Guindy Chennai, GSTIN: 33AABCP8821K1Z4.",
      ingestedAt: "2026-11-16 10:06:00 IST",
    }),
    buildFile({
      id: "f-142-bin",
      caseId: "case-142",
      fileName: "WhatsApp_Call_RawDump.enc",
      folder: c1Folder,
      recordType: "UNSUPPORTED",
      status: "UNSUPPORTED",
      rawContent: "ENCRYPTED_BINARY_UNSUPPORTED",
      ingestedAt: "2026-11-16 10:06:02 IST",
    }),
  ];

  // Case 2
  const c2Folder = "D:\\CyberCrime\\Cases\\Cr189_2026_InvestmentMule\\Evidence";
  const c2Files = [
    buildFile({ id: "f-189-cdr", caseId: "case-189", fileName: "CDR_Case189.csv", folder: c2Folder, recordType: "CDR", rawContent: CDR_CASE189, ingestedAt: "2026-12-01 11:20:00 IST" }),
    buildFile({ id: "f-189-ipdr", caseId: "case-189", fileName: "IPDR_Case189.csv", folder: c2Folder, recordType: "IPDR", rawContent: IPDR_CASE189, ingestedAt: "2026-12-01 11:20:02 IST" }),
    buildFile({ id: "f-189-caf", caseId: "case-189", fileName: "CAF_Case189.csv", folder: c2Folder, recordType: "CAF", rawContent: CAF_CASE189, ingestedAt: "2026-12-01 11:20:04 IST" }),
    buildFile({ id: "f-189-bank", caseId: "case-189", fileName: "Bank_ICICI_Case189.csv", folder: c2Folder, recordType: "BANK", rawContent: BANK_CASE189, ingestedAt: "2026-12-01 11:20:06 IST" }),
    buildFile({ id: "f-189-ncrp", caseId: "case-189", fileName: "NCRP_CFCFRMS_Case189.csv", folder: c2Folder, recordType: "NCRP_TRAIL", rawContent: NCRP_CASE189, ingestedAt: "2026-12-01 11:20:07 IST" }),
    buildFile({ id: "f-189-crypto", caseId: "case-189", fileName: "Crypto_USDT_Case189.csv", folder: c2Folder, recordType: "CRYPTO", rawContent: SAMPLE_CRYPTO_CSV, ingestedAt: "2026-12-01 11:20:09 IST" }),
    buildFile({ id: "f-189-fir", caseId: "case-189", fileName: "Complaint_Case189.txt", folder: c2Folder, recordType: "FIR_NOTES", rawContent: FIR_CASE189, ingestedAt: "2026-12-01 11:20:08 IST" }),
  ];

  // Case 3
  const c3Folder = "D:\\CyberCrime\\Cases\\Cr204_2026_UPIPhishing\\Evidence";
  const c3Files = [
    buildFile({ id: "f-204-cdr", caseId: "case-204", fileName: "CDR_Case204.csv", folder: c3Folder, recordType: "CDR", rawContent: CDR_CASE204, ingestedAt: "2026-12-08 09:40:00 IST" }),
    buildFile({ id: "f-204-ipdr", caseId: "case-204", fileName: "IPDR_Case204.csv", folder: c3Folder, recordType: "IPDR", rawContent: IPDR_CASE204, ingestedAt: "2026-12-08 09:40:02 IST" }),
    buildFile({ id: "f-204-caf", caseId: "case-204", fileName: "CAF_Case204.csv", folder: c3Folder, recordType: "CAF", rawContent: CAF_CASE204, ingestedAt: "2026-12-08 09:40:04 IST" }),
    buildFile({ id: "f-204-bank", caseId: "case-204", fileName: "Bank_SBI_Case204.csv", folder: c3Folder, recordType: "BANK", rawContent: BANK_CASE204, ingestedAt: "2026-12-08 09:40:06 IST" }),
    buildFile({ id: "f-204-ncrp", caseId: "case-204", fileName: "NCRP_CFCFRMS_Case204.csv", folder: c3Folder, recordType: "NCRP_TRAIL", rawContent: NCRP_CASE204, ingestedAt: "2026-12-08 09:40:07 IST" }),
  ];

  const mergeParsed = (items: typeof c1Files) => ({
    cdr: items.flatMap((x) => x.parsed.cdr),
    ipdr: items.flatMap((x) => x.parsed.ipdr),
    caf: items.flatMap((x) => x.parsed.caf),
    bank: items.flatMap((x) => x.parsed.bank),
    notes: items.flatMap((x) => x.parsed.notes),
    ncrp: items.flatMap((x) => x.parsed.ncrp),
    crypto: items.flatMap((x) => x.parsed.crypto),
  });

  return [
    {
      id: "case-142",
      crimeNumber: "Cr. No. 142/2026",
      ncrpId: "31911260048291",
      investigator: "Insp. Karthik Subramanian",
      title: "Digital Arrest & Fake CBI/TRAI Extortion Ring",
      titleTa: "டிஜிட்டல் அரெஸ்ட் மற்றும் போலி சிபிஐ/டிராய் மிரட்டல் கும்பல்",
      incidentDate: "2026-11-14",
      station: "Central Cyber Crime PS, Chennai",
      district: "Chennai",
      status: "ACTIVE",
      totalLossInr: 1850000,
      complainantName: "Dr. Ramanathan S",
      description:
        "Impersonation of TRAI/CBI officers over video call resulting in Rs. 18.50 Lakh coerced RTGS transfer to mule account HDFC-50200084912044 and rapid Layer-2 dispersion.",
      assignedFolder: c1Folder,
      outputFolder: "D:\\CyberCrime\\Cases\\Cr142_2026_DigitalArrest\\_KavalOutput",
      lastActivity: "2026-12-21 16:45:00 IST",
      files: c1Files.map((x) => x.file),
      parsed: mergeParsed(c1Files),
    },
    {
      id: "case-189",
      crimeNumber: "Cr. No. 189/2026",
      ncrpId: "31911280077120",
      investigator: "Insp. Karthik Subramanian",
      title: "WhatsApp VIP Stock Investment & Mule Network",
      titleTa: "வாட்ஸ்அப் விஐபி பங்கு முதலீட்டு மோசடி மற்றும் மியூல் வலைப்பின்னல்",
      incidentDate: "2026-11-28",
      station: "Coimbatore City Cyber Crime PS",
      district: "Coimbatore",
      status: "UNDER_REVIEW",
      totalLossInr: 3420000,
      complainantName: "Karthikeyan V",
      description:
        "Fake institutional IPO trading app fraud of Rs. 34.20 Lakh routed through ICICI mule account 009205004812 into shared Chennai mule account HDFC-50200084912044.",
      assignedFolder: c2Folder,
      outputFolder: "D:\\CyberCrime\\Cases\\Cr189_2026_InvestmentMule\\_KavalOutput",
      lastActivity: "2026-12-20 14:18:00 IST",
      files: c2Files.map((x) => x.file),
      parsed: mergeParsed(c2Files),
    },
    {
      id: "case-204",
      crimeNumber: "Cr. No. 204/2026",
      ncrpId: "31912060055102",
      investigator: "Insp. Karthik Subramanian",
      title: "TANGEDCO / SBI KYC UPI Phishing Ring",
      titleTa: "மின்சார வாரியம் / எஸ்பிஐ கேஒய்சி யுபிஐ பிஷிங் கும்பல்",
      incidentDate: "2026-12-06",
      station: "Madurai City Cyber Crime PS",
      district: "Madurai",
      status: "CHARGESHEET_PREP",
      totalLossInr: 645000,
      complainantName: "Meenakshi Sundaram",
      description:
        "SMS disconnection threat & KYC phishing APK resulting in Rs. 6.45 Lakh UPI theft routed to SBI-40192837465 and forwarded to shared UPI handle rajan.enterprises@okaxis.",
      assignedFolder: c3Folder,
      outputFolder: "D:\\CyberCrime\\Cases\\Cr204_2026_UPIPhishing\\_KavalOutput",
      lastActivity: "2026-12-19 18:10:00 IST",
      files: c3Files.map((x) => x.file),
      parsed: mergeParsed(c3Files),
    },
  ];
}

export const INITIAL_BANK_REQUESTS: BankInfoRequest[] = [
  {
    id: "req-142-hdfc",
    caseId: "case-142",
    kind: "HOLD",
    targetLabel: "HDFC Layer-1 mule account",
    accountNumber: "HDFC-50200084912044",
    bankName: "HDFC Bank",
    ifsc: "HDFC0001234",
    status: "RESPONDED",
    approvingOfficer: "Insp. Karthik Subramanian",
    dateSent: "2026-11-15 09:10:00 IST",
    responseReceived: "2026-11-15 16:40:00 IST",
    amountHeld: 42000,
    holdStatus: "PARTIAL_HOLD",
    notes: "Partial lien on residual Layer-1 balance. DRAFT notice only — no automatic freeze.",
    draftNotice: "DRAFT Section 94/106 BNSS — for officer review. Not a live freeze instruction.",
    createdAt: "2026-11-15 08:55:00 IST",
    updatedAt: "2026-11-15 16:40:00 IST",
  },
  {
    id: "req-142-icici",
    caseId: "case-142",
    kind: "HOLD",
    targetLabel: "ICICI Layer-2 Arun Kumar Enterprises",
    accountNumber: "ICICI-004105091288",
    bankName: "ICICI Bank",
    ifsc: "ICIC0000410",
    status: "SENT",
    approvingOfficer: "Insp. Karthik Subramanian",
    dateSent: "2026-11-15 10:05:00 IST",
    responseReceived: "",
    amountHeld: 0,
    holdStatus: "PENDING_RESPONSE",
    notes: "Hold request sent. Awaiting ICICI nodal reply.",
    draftNotice: "DRAFT Section 94/106 BNSS — for officer review. Not a live freeze instruction.",
    createdAt: "2026-11-15 09:50:00 IST",
    updatedAt: "2026-11-15 10:05:00 IST",
  },
  {
    id: "req-142-yes",
    caseId: "case-142",
    kind: "INFO",
    targetLabel: "Yes Bank Crypto P2P Escrow KYC + trail",
    accountNumber: "YESB-008291044112",
    bankName: "Yes Bank",
    ifsc: "YESB0000082",
    status: "SENT",
    approvingOfficer: "Insp. Karthik Subramanian",
    dateSent: "2026-11-16 11:20:00 IST",
    responseReceived: "",
    amountHeld: 0,
    holdStatus: "PENDING_RESPONSE",
    notes: "KYC and Layer-2 statement requested.",
    draftNotice: "DRAFT Section 94 BNSS information request — for officer review.",
    createdAt: "2026-11-16 11:00:00 IST",
    updatedAt: "2026-11-16 11:20:00 IST",
  },
  {
    id: "req-142-telecom",
    caseId: "case-142",
    kind: "TELECOM",
    targetLabel: "Airtel CAF/CDR for +91 73580 44109",
    accountNumber: "",
    bankName: "Airtel",
    ifsc: "",
    status: "SENT",
    approvingOfficer: "Insp. Karthik Subramanian",
    dateSent: "2026-11-16 12:00:00 IST",
    responseReceived: "",
    amountHeld: 0,
    holdStatus: "NONE",
    notes: "Call-forwarded Layer-2 number. CAF still pending.",
    draftNotice: "DRAFT Section 94 BNSS telecom requisition — for officer review.",
    createdAt: "2026-11-16 11:45:00 IST",
    updatedAt: "2026-11-16 12:00:00 IST",
  },
  {
    id: "req-189-idfc",
    caseId: "case-189",
    kind: "HOLD",
    targetLabel: "IDFC Shenzhen OTC Desk",
    accountNumber: "IDFC-100948120991",
    bankName: "IDFC First Bank",
    ifsc: "IDFB0001009",
    status: "SENT",
    approvingOfficer: "Insp. Karthik Subramanian",
    dateSent: "2026-11-30 10:15:00 IST",
    responseReceived: "",
    amountHeld: 0,
    holdStatus: "PENDING_RESPONSE",
    notes: "Night IMPS hop. Bank response pending.",
    draftNotice: "DRAFT Section 94/106 BNSS — for officer review. Not a live freeze instruction.",
    createdAt: "2026-11-30 10:00:00 IST",
    updatedAt: "2026-11-30 10:15:00 IST",
  },
  {
    id: "req-204-axis",
    caseId: "case-204",
    kind: "HOLD",
    targetLabel: "Axis UPI rajan.enterprises@okaxis",
    accountNumber: "AXIS-RAJAN-UPI",
    bankName: "Axis Bank",
    ifsc: "UTIB0000UPI",
    status: "DRAFT",
    approvingOfficer: "",
    dateSent: "",
    responseReceived: "",
    amountHeld: 0,
    holdStatus: "HOLD_REQUESTED",
    notes: "Shared UPI handle across Cr. 189 and Cr. 204. Draft only.",
    draftNotice: "DRAFT Section 94/106 BNSS — for officer review. Not a live freeze instruction.",
    createdAt: "2026-12-07 09:30:00 IST",
    updatedAt: "2026-12-07 09:30:00 IST",
  },
];

export const INITIAL_MEMORY_NOTES: CaseMemoryNote[] = [
  {
    id: "mem-1",
    caseId: "case-142",
    author: "Insp. Karthik Subramanian",
    createdAt: "2026-11-17 11:30:00 IST",
    text: "Tower dump around Guindy Industrial Estate (Cell 404-45-1021-8815) corroborates +91 98401 77219 presence during the 11:39 IST RTGS transfer.",
    tag: "VERIFIED",
  },
  {
    id: "mem-2",
    caseId: "case-142",
    author: "Insp. Karthik Subramanian",
    createdAt: "2026-11-18 15:05:00 IST",
    text: "Need CAF & CDR for Layer-2 call-forwarded number +91 73580 44109 and CCTV footage from Tambaram West ATM (02:22 IST withdrawal).",
    tag: "GAP",
  },
  {
    id: "mem-3",
    caseId: "case-189",
    author: "Insp. Karthik Subramanian",
    createdAt: "2026-12-02 10:15:00 IST",
    text: "Cross-case match confirmed: HDFC-50200084912044 and +91 98401 77219 appear in Chennai Cr. No. 142/2026. Coordinate with Chennai Central CCPS.",
    tag: "LEAD",
  },
];
