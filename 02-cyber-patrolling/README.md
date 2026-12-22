# Kaval AI Patrol — Track 2: Agentic AI for Cyber Patrolling & Digital Intelligence

**Tamil Nadu Police Hackathon 2026 · Cyber Crime Wing · Track 2**

Kaval AI Patrol is a locally runnable, agentic decision-support prototype that turns daily NCRP complaint exports into prioritised, evidence-backed website intelligence for Cyber Patrolling officers. An orchestrator delegates each batch to specialist agents that extract cyber indicators, correlate them with a local intelligence database, passively inspect websites, enrich domain and blacklist intelligence, analyse payment infrastructure, and score and classify each website. Every AI output is a recommendation: a **Cyber Patrolling Officer must verify** a record before the **DRAFT** Section 79(3)(b) notice can be generated.

> **Demo notice:** All complaint rows, domains, UPI IDs and intelligence entries are **synthetic**. Website inspection is a **passive sandbox simulation** — the app never opens live suspect sites, solves CAPTCHAs, submits credentials or makes payments.

## Source

This folder contains the redesigned Kaval AI Patrol app from the private Cursor repository `gokulsenthil-k/kaval-ai-patrol`, branch `cursor/kaval-ai-patrol-demo-21da`, commit `1f593f5` ("Redesign Kaval AI Patrol UI/UX as a polished command center"). Every file was verified byte-for-byte against that commit's git object hashes. The only code change is the local port: `dev` and `start` run on **3002**.

## Quick start

Requirements: Node.js 20+ (tested on Node 24) and npm. No API keys, database or internet service are required at runtime.

```bash
cd D:\CyberCrime\02-cyber-patrolling
npm install
npm run dev
```

Open **http://localhost:3002**.

Production mode:

```bash
npm run build
npm start        # http://localhost:3002
```

Other scripts: `npm run lint` (ESLint).

If you start the three track apps together they will not clash: Track 1 uses 3001, Track 2 uses 3002, Track 3 uses 3003.

## Demo flow (under 3 minutes)

1. **NCRP Intake** (`/intake`) — load the synthetic Tamil Nadu batch (14 complaints), or download the demo CSV and upload it to see SHA-256 file hashing, duplicate detection and rejected rows.
2. **Agentic Patrol** (`/patrol`) — run the orchestrator and watch six specialist agents work through a live, streamed activity feed.
3. **Triage Queue** (`/queue`) — filter by risk tier, open a website's evidence record (`/queue/[id]`), review highlighted complaint spans, redirect chain, evidence snapshot with SHA-256, domain intelligence, the 16 payment red flags and the weighted score.
4. **Officer verification gate** — accept, reject, override, mark for further examination or mark benign; confirm individual red flags and add remarks.
5. **Draft notice** (`/notices/[id]`) — locked (HTTP 423) until verification is **Confirmed**; then view, print / save as PDF, or download HTML / DOC.
6. **Infrastructure** (`/graph`), **Monitoring** (`/monitoring`), **Scoring Rules** (`/rules`), **Audit Log** (`/audit`) — cluster graph, re-check alerts, live weight/threshold changes with recalculation, and the append-only hash chain.
7. **Export CSV** on the Triage Queue downloads the consolidated record in the requirement document's output format.

State is held in memory per browser session (an HttpOnly session cookie) and resets when the server restarts or when the demo is reset.

## Folder structure

```
02-cyber-patrolling/
├─ README.md                  This file
├─ DOCUMENTATION.md           Full technical documentation, compliance matrix, demo script
├─ package.json               Next.js 16 / React 19; dev & start on port 3002
├─ package-lock.json
├─ next.config.ts
├─ tsconfig.json
├─ eslint.config.mjs
├─ public/                    Static assets and link-preview image (og.jpg)
└─ src/
   ├─ app/
   │  ├─ page.tsx             Command Desk (overview, stats, 3-step judge demo)
   │  ├─ intake/page.tsx      NCRP Intake (sample batch, CSV/XLSX upload)
   │  ├─ patrol/page.tsx      Live Agentic Patrol (agent cards, streamed feed)
   │  ├─ queue/page.tsx       Prioritised Triage Queue + CSV export
   │  ├─ queue/[id]/page.tsx  Evidence detail + officer verification gate
   │  ├─ notices/[id]/page.tsx DRAFT Section 79(3)(b) notice
   │  ├─ graph/page.tsx       Infrastructure cluster graph
   │  ├─ monitoring/page.tsx  Periodic monitoring re-checks and alerts
   │  ├─ rules/page.tsx       Configurable scoring rules, weights, thresholds
   │  ├─ audit/page.tsx       Hash-chained audit timeline
   │  ├─ layout.tsx, globals.css, favicon.ico
   │  └─ api/                 Route handlers: intake (sample/upload/template), patrol (SSE),
   │                          queue, verify, notice, graph, monitoring, rules, export,
   │                          audit, state, reset
   ├─ components/AppShell.tsx Sidebar navigation, IST clock, DEMO banner, shared UI primitives
   └─ lib/
      ├─ intake.ts            CSV/XLSX parsing, header mapping, validation, dedupe, hashing
      ├─ extract.ts           Indicator extraction (URLs, domains, social, Telegram, WhatsApp, UPI, email, phone)
      ├─ correlate.ts         Local intel correlation, look-alike / TLD / typo detection
      ├─ intel.ts             Synthetic local intelligence database and brand watchlist
      ├─ inspect.ts           Passive sandbox inspection, failures, evidence SHA-256
      ├─ enrich.ts            Domain / WHOIS / DNS / TLS intelligence and blacklist verdict
      ├─ payment.ts           Payment modes and 16 payment red flags, payment risk %
      ├─ score.ts             37 weighted website red flags, risk score, level, action
      ├─ classify.ts          Website / fraud type classification with confidence
      ├─ scoring-config.ts    Default rules, weights, thresholds, fraud categories
      ├─ graph.ts             Infrastructure graph and cluster detection
      ├─ notice.ts            DRAFT notice HTML and consolidated triage CSV
      ├─ pipeline.ts          Orchestrator that runs the specialist agents
      ├─ sample-data.ts       Synthetic NCRP complaints, domain fixtures, demo CSV
      ├─ store.ts             In-memory per-session state and hash-chained audit log
      ├─ session.ts           Per-browser session isolation
      ├─ guard.ts             Rate limits, request body limits, safe download names
      ├─ hash.ts              SHA-256 helpers
      └─ types.ts             Shared TypeScript types
```

## Local-first architecture notes

- **Runs entirely on the local machine.** Next.js serves both the UI and the API route handlers; there is no external database, cloud AI call, or network request to suspect sites.
- **In-memory state.** `src/lib/store.ts` keeps each browser's demo state in process memory, keyed by a random HttpOnly session cookie, with a cap of 200 sessions (oldest evicted). Restarting the server clears all state.
- **Integrity.** Uploaded files, complaint rows, evidence captures and every audit entry are hashed with SHA-256 (`src/lib/hash.ts`). The audit log is hash-chained: each entry stores the previous entry's hash.
- **Upload safety.** Uploads are limited to 2 MB and 500 rows; XLSX parsing (`fflate`) rejects oversized or suspiciously compressed archives. API routes apply per-session rate limits and JSON body size limits (`src/lib/guard.ts`).
- **Human-in-the-loop.** The notice API returns HTTP 423 until the record's verification status is `Confirmed`.
- **Where a production build would differ.** A production deployment would replace the synthetic fixtures with authorised WHOIS/DNS/threat-intel sources and a sandboxed headless browser, add a local LLM for contextual extraction and classification (the demo uses deterministic keyword/pattern rules), persist evidence and audit records to an access-controlled local store, and add officer authentication and role-based access. See `DOCUMENTATION.md` for the full mapping and known limitations.

## Documentation

See [`DOCUMENTATION.md`](./DOCUMENTATION.md) for the architecture diagram, the capability (a)–(p) compliance matrix, the red-flag and scoring reference, safeguards, limitations and the 3-minute judge demo script.
