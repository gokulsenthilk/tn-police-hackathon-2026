# Kaval AI Investigator — Track 1: Agentic AI for Cybercrime Investigation

**Tamil Nadu Police Hackathon 2026 · Track 1 (AI Investigation Chat & CoWork System)**

Kaval AI Investigator is a 100% local, offline-first Next.js (App Router) + TypeScript application designed for Investigating Officers (IOs) and Administrators of the Tamil Nadu Police Cyber Crime Wing. It ingests read-only case evidence folders (CDR, IPDR, CAF, Bank Statements, FIR Notes, Scanned PDFs), computes cryptographic SHA-256 hashes, provides bilingual (**English + தமிழ்**) investigation chat with clickable row-level citations, builds entity link graphs and correlated timelines, suggests investigative next steps, offers on-demand Indian cyber-law references, drafts watermarked `DRAFT` Section 94 BNSS notices/reports, and maintains a tamper-evident hash-chained audit trail.

---

## Quick Start (Runs on Port `3001`)

```bash
cd D:\CyberCrime\01-cybercrime-investigation
npm install
npm run dev
```

Open **http://127.0.0.1:3001** in your browser.

### Production Build & Start
```bash
npm run build
npm run start
```

### Demo Login Credentials (FR-1.1 & FR-1.2)
| Role | Username | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Investigating Officer (IO)** | `io.karthik` | `tnpolice@2026` | Full case intake, parsing, bilingual chat, analytics, CoWork, and `DRAFT` document generation |
| **Administrator** | `admin.meena` | `admin@2026` | View & export hash-chained audit log, export PII-anonymized case data (FR-15.6), configure local AI model. **Blocked at backend API (403) from chat, parsing, or doc generation (FR-1.3).** |

---

## Offline / Local-First Design
- **Zero External API Keys or Cloud Calls**: Binds strictly to loopback (`127.0.0.1:3001`). No telemetry, no external fonts, and no cloud LLM calls.
- **Deterministic Grounded Engine (Default)**: Every count, ranking, financial pattern, timeline correlation, and inline citation `[File: ..., Row ...]` is computed deterministically from the parsed case records so zero facts are fabricated.
- **Optional Local Ollama Support**: Officers can optionally enable a local Ollama endpoint at `http://127.0.0.1:11434` (e.g., `qwen2.5:7b-instruct-q4_K_M`) in the **Audit Log & Governance** tab. Non-loopback URLs are rejected at the backend.

---

## Folder Structure
```text
01-cybercrime-investigation/
├── package.json                    # Configured for port 3001 on 127.0.0.1
├── next.config.ts
├── tailwind.config.ts
├── README.md                       # Quick start & overview
├── DOCUMENTATION.md                # Full architecture, FR-1.1–15.12 matrix & judge demo script
└── src/
    ├── app/
    │   ├── layout.tsx              # Dark navy TN Police Cyber Crime Wing shell
    │   ├── page.tsx                # Entry point
    │   ├── globals.css
    │   └── api/
    │       ├── auth/route.ts       # Local credential authentication
    │       ├── investigate/route.ts# Backend RBAC guard (FR-1.3) + grounded engine + loopback Ollama
    │       └── health/route.ts     # Offline loopback & optional local Ollama ping
    ├── components/
    │   ├── KavalInvestigatorApp.tsx# Shell, Login, Lock Screen (FR-1.4), Case Switcher, Citation Drawer
    │   ├── CaseDashboardView.tsx   # Multi-case KPIs, case table/cards, Upload NCRP file
    │   ├── NcrpUploadModal.tsx     # Dashboard NCRP picker, mapping, new/existing case load
    │   ├── EvidenceIntakeView.tsx  # Read-only intake, SHA-256 hashing, parse gate, OCR, Excel mapping
    │   ├── FinancialWorkbenchView.tsx # Layer trail, KPIs, account drill-down, bank/telecom tracker
    │   ├── CryptoWorkbenchView.tsx # Crypto / USDT trail, Top Holders explorer, Wallet Intel
    │   ├── CryptoWalletIntelPanel.tsx # Evidence-grounded wallet intelligence inspector
    │   ├── ExcelMappingPanel.tsx   # Interactive NCRP column mapping before Confirm & Parse
    │   ├── InvestigationChatView.tsx# Bilingual EN/TA chat, quick prompts, clickable citations
    │   ├── AnalyticsView.tsx       # Entity Graph, Correlated Timeline, Financial & Mule Flow
    │   ├── CoWorkDocsView.tsx      # Next Steps, On-Demand Legal Panel, Case Memory, DRAFT DocGen
    │   └── AuditGovernanceView.tsx # Hash-chained Audit Log, Admin Export, Anonymization, Ollama UI
    └── lib/
        ├── types.ts                # Strongly typed domain models
        ├── crypto.ts               # Real SHA-256 hashing (Web Crypto / Node) & IST formatting
        ├── parser.ts               # CDR (preamble-aware), IPDR, CAF, Bank, NCRP, FIR & JSON parser
        ├── excelIntake.ts          # Client-side .xlsx/.xls parse, column mapping, sample workbook
        ├── financialWorkbench.ts   # Layer trail, KPIs without double-counting, account drill-down
        ├── seedData.ts             # 3 realistic synthetic TN cybercrime cases with cross-case links
        ├── analytics.ts            # Cross-case linkage, rankings, timeline, graph, steps & legal maps
        ├── chatEngine.ts           # Bilingual EN/TA grounded query engine & FR-7.4 refusal guard
        └── docGenerator.ts         # FR-4.3 / FR-12.x DRAFT report, notices, email & printable HTML
```

---

## Disclaimer
All cases, phone numbers, IMEIs, bank accounts, and subscriber details pre-loaded in this application are **100% synthetic demonstration data**. AI outputs are decision-support indicators only and require verification by the Investigating Officer.
