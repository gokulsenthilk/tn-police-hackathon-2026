# Kaval AI Investigator — Comprehensive Technical & Hackathon Documentation

**Track 1: Agentic AI for Cybercrime Investigation (TN Police Hackathon 2026)**
**Application Folder:** `D:\CyberCrime\01-cybercrime-investigation` · **Local Port:** `3001` (`http://127.0.0.1:3001`)

---

## 1. System Architecture

```mermaid
flowchart TB
    subgraph Workstation["Investigator Local Workstation (127.0.0.1:3001 — 100% Offline)"]
        UI["Next.js 15 App Router UI\n(Dark Navy / Brass Command Center)"]
        Auth["Auth & Inactivity Lock\n(FR-1.1 – FR-1.4)"]
        RBAC["Backend API RBAC Guard\n/api/investigate (FR-1.3)"]
        Intake["Read-Only Folder Intake\n+ SHA-256 Hasher (FR-3 & FR-4)"]
        Parser["Structured Record Parsers\nCDR · IPDR · CAF · Bank · OCR\n(FR-5 & FR-6)"]
        Engine["Deterministic Grounded Engine\nBilingual EN/TA + Citation Guard\n(FR-7, FR-8, FR-15.4)"]
        Ollama["Optional Local Ollama LLM\n127.0.0.1:11434 Only (FR-14.2)"]
        CoWork["Agentic CoWork & DocGen\nNext Steps · On-Demand Legal · DRAFTs\n(FR-9 – FR-12)"]
        Audit["Append-Only Hash-Chained Audit Log\nSHA-256 prevHash → entryHash\n(FR-13)"]
    end

    Evidence[("Read-Only Case Evidence Folder\n(Original Files Never Modified)")] --> Intake
    Intake --> Parser
    Parser --> Engine
    UI --> Auth --> RBAC --> Engine
    Engine -. "Optional Loopback Only" .-> Ollama
    Engine --> CoWork
    CoWork --> Output[("Separate Output Folder\n_KavalOutput (Excluded from Scans)")]
    Intake --> Audit
    RBAC --> Audit
    CoWork --> Audit
```

---

## 2. Official Specification Compliance Matrix (FR-1.1 – FR-15.12)

| Spec Section | Requirement IDs | Implementation in Kaval AI Investigator | Source Module(s) |
| :--- | :--- | :--- | :--- |
| **1. Auth & Access Control** | FR-1.1, FR-1.2, FR-1.3, FR-1.4 | Login gate with username/password; IO vs Administrator roles; backend API `403 Forbidden` enforcement blocking Admin from chat/parse/docgen; configurable inactivity screen lock (default 30 min) + manual Lock button. | `src/app/api/auth/route.ts`, `src/app/api/investigate/route.ts`, `src/components/KavalInvestigatorApp.tsx` |
| **2. Case Management** | FR-2.1, FR-2.2, FR-2.3, FR-2.4 | Create cases with Crime No., Date, Station, District, Description & manual folder path; list & reopen cases with isolated history; automatic Cross-Case Intelligence banner & entity matching citing exact case/file/row. | `src/lib/seedData.ts`, `src/lib/analytics.ts`, `src/components/KavalInvestigatorApp.tsx` |
| **3. Folder Scanning & Intake** | FR-3.1 – FR-3.5 | Scans uploaded/pre-loaded CSV/TXT/JSON/PDF; displays inventory table with size, detected type & status; manual selection & explicit **Confirm & Parse** gate (FR-3.3); dropdown type override (FR-3.4); unsupported files reported & skipped without halting batch (FR-3.5). | `src/lib/parser.ts`, `src/components/EvidenceIntakeView.tsx` |
| **4. Evidence Integrity** | FR-4.1 – FR-4.4 | Computes real SHA-256 hash of raw bytes at intake; read-only folder access; Reports include Case No., source filenames + SHA-256 hashes, author, IST timestamp & verbatim FR-4.3 disclaimer; Letters/Emails omit hashes/disclaimer per FR-4.3; generated docs hashed & versioned (`v1`, `v2`, never overwritten). | `src/lib/crypto.ts`, `src/lib/docGenerator.ts` |
| **5. Record Parsing** | FR-5.1 – FR-5.6 | Parses CDR (skipping telecom metadata preamble lines above header), IPDR, CAF, Bank Statements, and FIR Notes; every parsed row retains `fileId`, `fileName`, and `rowNumber`; displays import summary with rows read, rejected rows with exact reasons, and warnings. | `src/lib/parser.ts`, `src/components/EvidenceIntakeView.tsx` |
| **6. OCR for Scanned Docs** | FR-6.1 – FR-6.5 | Identifies scanned PDFs lacking text layer (`Bank_KYC_Scan_Case142.pdf`) as `NEEDS_OCR`; officer-triggered local OCR produces separate `processed extract (OCR)` with page confidence score (`86%`), disclosed whenever cited in chat. | `src/components/EvidenceIntakeView.tsx`, `src/lib/chatEngine.ts` |
| **7. Chat Interface** | FR-7.1 – FR-7.5 | Free-form natural-language chat in **English**, **தமிழ் (Tamil)**, and mixed Tanglish; responds in the officer's language; every factual claim cites `[File: ..., Row ...]` (clickable to inspect raw row); clear refusal when data is absent (FR-7.4); supports follow-up references within active case (FR-7.5). | `src/lib/chatEngine.ts`, `src/components/InvestigationChatView.tsx` |
| **8. Analysis & Correlation** | FR-8.1 – FR-8.6 | Subscriber/number profiles; call frequency rankings, night calls (00:00–05:00 IST), call forwarding; configurable ±15m/±30m/±60m CDR↔Bank correlation timeline; rapid credit-then-debit & round-amount transfer detection; mandatory **FR-8.6** banner stating findings are indicators for IO verification, not conclusions of guilt. | `src/lib/analytics.ts`, `src/components/AnalyticsView.tsx` |
| **9. Investigation Guidance** | FR-9.1 – FR-9.3 | "What next?" / `அடுத்து என்ன விசாரணை நடவடிக்கை?` suggests prioritized steps (missing CAF requisition, Layer-2 bank freeze, ATM CCTV preservation, cross-case coordination), each tied to its finding & source citation with officer approval checkboxes. | `src/lib/analytics.ts`, `src/components/CoWorkDocsView.tsx` |
| **10. Legal Guidance** | FR-10.1, FR-10.2 | Hidden by default and revealed **strictly on officer request** (via Chat or "Request Legal Provisions" button); maps BNS 2023, IT Act 2000, BNSS 2023 & BSA 2023 sections to case facts with mandatory Legal Cell verification disclaimer. | `src/lib/analytics.ts`, `src/components/CoWorkDocsView.tsx` |
| **11. Memory & Persistence** | FR-11.1 – FR-11.3 | Per-case isolated chat histories and Case Memory Notes (`LEAD`, `VERIFIED`, `GAP`, `SUPERVISOR_NOTE`); conversation memory never leaks across cases. | `src/components/KavalInvestigatorApp.tsx`, `src/components/CoWorkDocsView.tsx` |
| **12. Document Generation** | FR-12.1 – FR-12.6 | Triggerable from chat or CoWork; supports Investigation Report, Section 94 BNSS Telecom Notice, Section 94/106 BNSS Bank Freeze Notice, and Plain-Text Email Draft; reusable custom templates; mandatory field check (FR-12.3); exports `.DOC`, printable HTML/PDF with `DRAFT` watermark, or `.TXT`; never auto-sends emails (FR-12.5); saves to separate `_KavalOutput` folder excluded from scans. | `src/lib/docGenerator.ts`, `src/components/CoWorkDocsView.tsx` |
| **13. Audit Trail** | FR-13.1 – FR-13.3 | Logs login, logout, role switch, lock, case access, folder scan, parse, OCR, chat query, citation inspection, step approval, legal request, doc generation, RBAC denial, and exports with user, role, workstation, IST timestamp, model version, and SHA-256 hash chain; append-only (no edit/delete); Administrator JSON/CSV export. | `src/components/AuditGovernanceView.tsx`, `src/components/KavalInvestigatorApp.tsx` |
| **14. Local & Offline Ops** | FR-14.1 – FR-14.3 | Runs on `127.0.0.1:3001` with zero internet dependency; no external API calls; loopback-only guard on optional Ollama integration. | `package.json`, `src/app/api/investigate/route.ts` |
| **15. Local AI Model** | FR-15.1 – FR-15.12 | Documented local deterministic engine + optional local `qwen2.5:7b-instruct-q4_K_M` via Ollama; model version & SHA-256 manifest logged in audit trail; Admin PII-anonymized export (FR-15.6); hardware spec stated below. | `src/lib/seedData.ts`, `src/components/AuditGovernanceView.tsx` |

---

## 3. Synthetic Tamil Nadu Case Datasets & Cross-Case Intelligence

Three synthetic Tamil Nadu cybercrime cases are pre-loaded with intentional cross-case entity overlaps to demonstrate **FR-2.4**:

1. **`Cr. No. 142/2026` — Digital Arrest & Fake CBI/TRAI Extortion Ring** (*Central Cyber Crime PS, Chennai · Loss: ₹18,50,000*)
   - Files: `CDR_Case142.csv` (includes telecom metadata preamble lines & 1 malformed row to demonstrate FR-5.1 & FR-5.6), `IPDR_Case142.csv`, `CAF_Case142.csv`, `Bank_HDFC_Case142.csv`, `FIR_Notes_Case142.txt`, `Bank_KYC_Scan_Case142.pdf` (`NEEDS_OCR`), and `WhatsApp_Call_RawDump.enc` (`UNSUPPORTED`).
2. **`Cr. No. 189/2026` — WhatsApp VIP Stock Investment & Mule Network** (*Coimbatore City Cyber Crime PS · Loss: ₹34,20,000*)
   - Files: `CDR_Case189.csv`, `IPDR_Case189.csv`, `CAF_Case189.csv`, `Bank_ICICI_Case189.csv`, `Complaint_Case189.txt`.
3. **`Cr. No. 204/2026` — TANGEDCO / SBI KYC UPI Phishing Ring** (*Madurai City Cyber Crime PS · Loss: ₹6,45,000*)
   - Files: `CDR_Case204.csv`, `IPDR_Case204.csv`, `CAF_Case204.csv`, `Bank_SBI_Case204.csv`.

### Intentional Cross-Case Shared Entities (FR-2.4)
- **Mobile Number:** `+91 98401 77219` (Chennai Cr. 142/2026 ↔ Coimbatore Cr. 189/2026)
- **Handset IMEI:** `864512059812341` (Chennai Cr. 142/2026 ↔ Coimbatore Cr. 189/2026)
- **Mule Bank Account:** `HDFC-50200084912044` (Chennai Cr. 142/2026 ↔ Coimbatore Cr. 189/2026)
- **C2 / Server IP:** `103.178.42.19` (Chennai Cr. 142/2026 ↔ Coimbatore Cr. 189/2026)
- **Mule UPI Handle:** `rajan.enterprises@okaxis` (Coimbatore Cr. 189/2026 ↔ Madurai Cr. 204/2026)

---

## 4. Bilingual Citation Engine & Local AI Model Documentation (FR-15.10 – FR-15.12)

- **Primary Engine:** `kaval-local-engine-v1.0.0` — Deterministic TypeScript SQL-style query, correlation, and bilingual (EN/TA/Tanglish) synthesis engine. Guarantees **0% fabricated citations** and sub-second structured query latency.
- **Optional Local LLM Enhancement:** `qwen2.5:7b-instruct-q4_K_M` (Apache-2.0) served locally via Ollama at `http://127.0.0.1:11434`. System prompt enforces citation preservation and language mirroring; falls back seamlessly to deterministic engine if Ollama is offline.
- **Minimum Hardware Specification (FR-15.12):**
  - **CPU:** 8-core x86_64 (Intel Core i7 / AMD Ryzen 7)
  - **RAM:** 16 GB minimum (32 GB recommended for local 7B GGUF + large CDRs)
  - **Storage:** 12 GB free SSD space
  - **GPU:** Optional (NVIDIA 8 GB VRAM accelerates optional Ollama inference; deterministic engine runs on CPU in <50 ms)

---

## 5. 3-Minute Hackathon Judge Demo Script

1. **0:00 – 0:30 · Authentication, Offline Posture & Cross-Case Alert**
   - Sign in as `io.karthik` (`tnpolice@2026`). Point out the sticky `OFFLINE DEMO` banner, live IST clock, and the gold **Cross-Case Intelligence (FR-2.4)** banner linking Chennai `Cr. No. 142/2026` with Coimbatore `Cr. No. 189/2026`.
2. **0:30 – 1:15 · Bilingual Grounded Chat & Clickable Citations**
   - Click the **Tamil** prompt chip (`இந்த வழக்கில் முக்கிய சந்தேக நபர்கள் மற்றும் வங்கி பரிமாற்றங்களைக் காட்டு`). Show the Tamil response with inline `[File: ..., Row ...]` citations.
   - Click any citation badge to open the **Evidence Inspector Drawer** showing the exact highlighted raw CSV line and full SHA-256 hash.
   - Click the **FR-7.4 refusal test** chip (`Check passport and flight records`) to prove zero fabrication.
3. **1:15 – 1:55 · Evidence Intake, SHA-256, Rejected Rows & Local OCR**
   - Switch to **Evidence Intake & Hash**. Show SHA-256 hashes, telecom preamble warning (FR-5.1), rejected corrupt row report (FR-5.6), unsupported `.enc` skip (FR-3.5), and click **Run Local OCR** on `Bank_KYC_Scan_Case142.pdf` (FR-6.2).
4. **1:55 – 2:30 · Entity Link Graph, Correlated Timeline & CoWork Drafts**
   - Open **Graph, Timeline & Flow**: click a gold-dashed cross-case node, switch to **Crime Timeline** (±15m CDR↔Bank correlation), and **Financial Flow** (rapid 9-minute layering).
   - Open **CoWork, Legal & Drafts**: approve an investigative step, click **Request Legal Provisions** (demonstrating FR-10.1 on-demand rule), and generate a watermarked `DRAFT` **Investigation Summary Report** showing FR-4.3 source hashes & disclaimer.
5. **2:30 – 3:00 · Backend RBAC Enforcement & Tamper-Evident Audit Log**
   - Switch role in the top header to **Admin (`admin.meena`)**. Try running a chat query to demonstrate live `403 Forbidden` backend RBAC (FR-1.3).
   - Open **Audit Log & Governance**, show the verified SHA-256 hash chain, and demonstrate **Export Audit Log (JSON/CSV)** and **Export Anonymized Case (FR-15.6)**.
