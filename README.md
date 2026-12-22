# TN Police Hackathon 2026 — Agentic AI Cyber Crime Wing Demo Suite

Three locally runnable demo applications built for the **Tamil Nadu Police Hackathon 2026** (Cyber Crime Wing), one per track. Each app lives in its own folder, is a standalone Next.js + TypeScript project, and runs fully locally with **synthetic data** — no API keys required.

> **Demo notice:** All case data, complaints, domains, UPI IDs, phone numbers and intelligence entries are synthetic. AI outputs are decision-support recommendations only; officer/investigator verification is mandatory before any draft notice or report is produced.

## Apps

| Folder | Track | App | Port | README | Documentation |
|---|---|---|---|---|---|
| [`01-cybercrime-investigation/`](./01-cybercrime-investigation) | Track 1 — Agentic AI for Cybercrime Investigation | **Kaval AI Investigator** | `3001` | [README](./01-cybercrime-investigation/README.md) | [DOCUMENTATION](./01-cybercrime-investigation/DOCUMENTATION.md) |
| [`02-cyber-patrolling/`](./02-cyber-patrolling) | Track 2 — Agentic AI for Cyber Patrolling & Digital Intelligence | **Kaval AI Patrol** | `3002` | [README](./02-cyber-patrolling/README.md) | [DOCUMENTATION](./02-cyber-patrolling/DOCUMENTATION.md) |
| [`03-interactive-honeypots/`](./03-interactive-honeypots) | Track 3 — Interactive Honeypots for Suspect Identification & Profiling | **Kaval AI Honeypot** | `3003` | [README](./03-interactive-honeypots/README.md) | [DOCUMENTATION](./03-interactive-honeypots/DOCUMENTATION.md) |

### Track 1 — Kaval AI Investigator (port 3001)
Offline-first investigation workspace for Investigating Officers: role-based login and inactivity lock, read-only evidence intake (CDR, IPDR, CAF, bank statements, FIR notes, scanned PDFs) with SHA-256 hashing and local OCR, bilingual English/Tamil chat with clickable citations, entity link graph, timeline, financial-flow analytics, Indian cyber-law guidance, versioned `DRAFT` notices and a hash-chained audit log.

### Track 2 — Kaval AI Patrol (port 3002)
Turns NCRP complaint exports into prioritised, evidence-backed website intelligence: intake with CSV/XLSX upload, live multi-agent patrol pipeline, triage queue and evidence detail, payment red-flag analysis, infrastructure cluster graph, mandatory officer verification gate, `DRAFT` Section 79(3)(b) notices, monitoring re-checks, scoring rules and audit log. This is the redesigned build from `gokulsenthil-k/kaval-ai-patrol` (commit `1f593f5`).

### Track 3 — Kaval AI Honeypot (port 3003)
Investigator-controlled multi-agent honeypot command center: four coordinated agents, live multi-platform conversation controls (pause, resume, manual takeover, kill switch), two built-in authorised test storefronts (`/test-stores/store-a`, `/test-stores/store-b`), cross-platform correlation graph, SHA-256 evidence exports and live-ready Telegram/WhatsApp webhook routes.

## Quick start

Prerequisites: **Node.js 18.18+** (Node 20 LTS recommended) and npm.

Run each app in its own terminal:

```bash
# Track 1 → http://127.0.0.1:3001
cd 01-cybercrime-investigation && npm install && npm run dev

# Track 2 → http://localhost:3002
cd 02-cyber-patrolling && npm install && npm run dev

# Track 3 → http://localhost:3003
cd 03-interactive-honeypots && npm install && npm run dev
```

Track 1 demo login credentials (Investigating Officer and Administrator) are listed in [`01-cybercrime-investigation/README.md`](./01-cybercrime-investigation/README.md).

For a production-style run, use `npm run build && npm start` inside any app folder (each app keeps its own port).

## Repository layout

```
.
├── README.md                      ← you are here
├── .gitignore
├── 01-cybercrime-investigation/   ← Track 1: Kaval AI Investigator (port 3001)
├── 02-cyber-patrolling/           ← Track 2: Kaval AI Patrol (port 3002)
└── 03-interactive-honeypots/      ← Track 3: Kaval AI Honeypot (port 3003)
```

Build artifacts (`node_modules/`, `.next/`), environment files (`.env*`) and zip archives are intentionally excluded from this repository.
