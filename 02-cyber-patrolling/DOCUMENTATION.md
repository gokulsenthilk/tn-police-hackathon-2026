# Kaval AI Patrol — Comprehensive Technical & Hackathon Documentation

**Track 2: Agentic AI for Cyber Patrolling & Digital Intelligence — Tamil Nadu Police Hackathon 2026 (Cyber Crime Wing)**

Source: `gokulsenthil-k/kaval-ai-patrol` (Cursor Origin), branch `cursor/kaval-ai-patrol-demo-21da`, commit `1f593f5eec0bfab17a0de1fa6a4719b1cd8a865c` — "Redesign Kaval AI Patrol UI/UX as a polished command center". Local port: **3002**.

---

## 1. What was done to produce this folder

1. The redesigned app was taken from the private Cursor Origin repository `gokulsenthil-k/kaval-ai-patrol` at commit `1f593f5` on branch `cursor/kaval-ai-patrol-demo-21da` (the UI/UX redesign commit; `main` only has the initial "Initialize project" commit). Direct `git clone` from `origin.cursor.com` asked for credentials on the build machine, so all 62 files of that commit were retrieved through the repository's read API instead. Each file's git blob hash was recomputed and matched the commit tree (**62/62 identical**), so the code, synthetic data and assets are exactly the redesigned build.
2. `package.json`: `"dev"` changed to `next dev -p 3002` and `"start"` to `next start -p 3002`, so Track 2 runs beside Track 1 (3001) and Track 3 (3003).
3. `README.md` rewritten for local use on port 3002; this `DOCUMENTATION.md` added.
4. Verified: `npm install`, `npm run build` and `npx tsc --noEmit` all exit 0 (see section 10).
5. Copied into `D:\CyberCrime\02-cyber-patrolling` without `node_modules`, `.next` or `.git`.

---

## 2. System architecture

**Stack:** Next.js 16.5.3 (App Router), React 19.3.1, TypeScript 5, Tailwind CSS 4.3, `fflate` 0.8 for XLSX (ZIP) parsing, Node `crypto` for SHA-256. No database, no external AI service, no API keys.

```mermaid
flowchart LR
  subgraph Intake["NCRP Intake (/intake)"]
    S["Synthetic TN batch<br/>14 complaints"] --> B[(Batch in<br/>session state)]
    U["CSV / XLSX upload<br/>SHA-256, dedupe, rejects"] --> B
  end

  B --> O["Orchestrator<br/>lib/pipeline.ts"]
  O --> E1["Extraction Agent<br/>lib/extract.ts"]
  E1 --> E2["Correlation Agent<br/>lib/correlate.ts + intel.ts"]
  E2 --> E3["Inspection Agent<br/>lib/inspect.ts<br/>passive sandbox"]
  E3 --> E4["Enrichment Agent<br/>lib/enrich.ts<br/>domain + blacklist intel"]
  E4 --> E5["Payment Intelligence Agent<br/>lib/payment.ts<br/>16 payment red flags"]
  E5 --> E6["Scoring & Classification Agent<br/>lib/score.ts + classify.ts"]
  E6 --> R[(Triage records)]

  O -. "Server-Sent Events" .-> P["Live Agentic Patrol UI (/patrol)"]

  R --> Q["Triage Queue (/queue)"]
  Q --> D["Evidence detail (/queue/[id])"]
  D --> V{"Officer verification gate<br/>/api/verify"}
  V -- "Confirmed" --> N["DRAFT Section 79(3)(b) notice<br/>/notices/[id] · HTML / DOC / PDF"]
  V -- "Pending / Rejected" --> L["Notice locked (HTTP 423)"]

  R --> G["Infrastructure graph (/graph)<br/>lib/graph.ts"]
  R --> M["Monitoring (/monitoring)<br/>re-check alerts"]
  R --> X["CSV export (/api/export)"]
  C["Scoring Rules (/rules)<br/>weights + thresholds"] -- "recalculate" --> R
  O & V & N & M & C & X --> A["Hash-chained audit log (/audit)<br/>lib/store.ts"]
```

### 2.1 Screens

| Route | Screen | What it shows |
|---|---|---|
| `/` | Command Desk | Overview, animated statistics, "Judge demo — three steps" panel |
| `/intake` | NCRP Intake | Load synthetic batch; drag-and-drop CSV/XLSX; download demo CSV; file SHA-256, accepted / rejected / duplicate rows |
| `/patrol` | Agentic Patrol | Orchestrator and six specialist agent cards (Working/Done), progress, live colour-coded activity feed |
| `/queue` | Triage Queue | Prioritised table with risk score meters, tier filter cards, intel status, payment risk, verification status, **Export CSV** |
| `/queue/[id]` | Evidence detail | Highlighted complaint source spans, correlation hits, redirect-chain timeline, evidence snapshot with copyable SHA-256, domain intelligence, payment intelligence and 16 payment red flags, weighted formula breakdown, **Mandatory officer verification gate** |
| `/notices/[id]` | Draft notice | Locked until verified; DRAFT watermark; Print / Save as PDF, Download HTML, Download DOC |
| `/graph` | Infrastructure | Cluster grid of domains linked by shared IP, nameserver, certificate, redirect target and UPI |
| `/monitoring` | Monitoring | Watchlist of non-whitelisted domains with **Re-check now** and alerts |
| `/rules` | Scoring Rules | 37 website red-flag rules and 16 payment rules with weights and enable toggles, risk thresholds, **Save & recalculate** |
| `/audit` | Audit Log | Append-only, hash-chained timeline of every action |

The shell (`src/components/AppShell.tsx`) provides the icon sidebar, live IST clock and the sticky banner "DEMO · SYNTHETIC NCRP DATA · AI OUTPUT IS DECISION SUPPORT ONLY".

### 2.2 API route handlers

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/intake/sample` | POST | Load the synthetic Tamil Nadu batch |
| `/api/intake/template` | GET | Download `ncrp-tn-upload-demo.csv` |
| `/api/intake/upload` | POST | Upload CSV / TXT / XLSX (2 MB limit) |
| `/api/patrol` | POST | Run the patrol; streams events as Server-Sent Events |
| `/api/patrol` | GET | Patrol status and recorded events |
| `/api/queue`, `/api/queue/[id]` | GET | Triage list and one record |
| `/api/verify` | POST | Officer decision, flag confirmations, remarks |
| `/api/notice` | POST | Create draft notice (423 if not Confirmed) |
| `/api/notice?id=…&format=html\|doc` | GET | Download notice |
| `/api/graph` | GET | Infrastructure graph nodes, edges, clusters |
| `/api/monitoring` | GET / POST | Watchlist / run a re-check |
| `/api/rules` | GET / PUT | Read / update scoring configuration and recalculate |
| `/api/export` | GET | Consolidated triage CSV |
| `/api/audit` | GET | Audit entries |
| `/api/state` | GET | Dashboard counters |
| `/api/reset` | POST | Reset this browser's demo state |

### 2.3 Agents in the pipeline (`src/lib/pipeline.ts`)

| Agent | Module | Responsibility |
|---|---|---|
| Orchestrator | `pipeline.ts` | Validates that a batch is loaded, prevents concurrent runs, sequences agents, builds the monitoring watchlist |
| Extraction Agent | `extract.ts` | Extracts indicators from *Crime Additional Information* and *Suspect Details*, recording character spans for highlighting |
| Correlation Agent | `correlate.ts`, `intel.ts` | Matches indicators against the local intelligence database; detects look-alikes, TLD and typographical variants |
| Inspection Agent | `inspect.ts` | Passive sandbox capture: status, redirect chain, final URL, snapshot text, failures; SHA-256 of the evidence |
| Enrichment Agent | `enrich.ts` | Registrar, dates, status, abuse/legal email, nameservers, MX, IP, hosting, ASN, CDN, TLS, blacklist verdict |
| Payment Intelligence Agent | `payment.ts` | Payment modes, gateway, UPI IDs, QR payload, 16 payment red flags, Payment Risk % |
| Scoring & Classification Agent | `score.ts`, `classify.ts` | 37 website red flags, weighted risk score, risk level, recommended action, website/fraud type and confidence |

Each agent step writes an audit entry and emits an event to the live feed.

---

## 3. Capability compliance matrix — requirement document (a)–(p)

Status legend: **Implemented** = works in the demo; **Simulated** = implemented against synthetic fixtures rather than live/authorised sources; **Partial** = partly covered.

| # | Capability | Status | Where in this repo | Notes |
|---|---|---|---|---|
| (a) | Ingest daily NCRP complaint data (XLSX/CSV), analyse Crime Additional Information and suspect details | Implemented | `src/lib/intake.ts`, `src/app/api/intake/*`, `src/app/intake/page.tsx` | CSV/TXT/XLSX; header aliases (e.g. "Complaint ID", "NCRP ID", "Ack No"); required columns Complaint ID + Crime Additional Information; file SHA-256; row hash; duplicate Complaint ID / content detection; rejected rows with reasons; 2 MB / 500 row limits; XLSX archive-bomb guard |
| (b) | Extract cyber indicators (websites, domains, social profiles, Instagram, Facebook, Telegram, WhatsApp, email, phone, payment identifiers) using keyword patterns, NLP, local LLM | Partial | `src/lib/extract.ts` | Regex/keyword patterns for URL, domain, WhatsApp, Telegram, Instagram, Facebook, email, UPI, Indian phone, @handles; domains derived from URLs; source spans kept. **No local LLM/NLP model is wired in** — extraction is deterministic pattern matching |
| (c) | Correlate with existing intelligence; status New / Previously Reported / Blacklisted / Under Monitoring / Previously Actioned / Whitelisted or Benign | Implemented (synthetic intel DB) | `src/lib/correlate.ts`, `src/lib/intel.ts` | Exact match on domains, UPI IDs, handles; TLD variants; Levenshtein edit distance ≤ 2; similar second-level labels; brand-impersonation watchlist (SBI, HDFC, NSE, TNeGA e-Sevai, TNPSC, Income Tax). `primaryStatus` picks the strongest status for the domain |
| (d) | Website access, content analysis and screenshot evidence; record failures | Simulated | `src/lib/inspect.ts`, `src/lib/sample-data.ts`, `src/app/queue/[id]/page.tsx` | Records original URL, redirect chain, final URL, HTTP status, capture time, page title, visible text, page elements, snapshot preview, SHA-256 of the evidence body. Failures modelled: CAPTCHA, geo-block, expired domain, DNS failure (type also allows timeout, login required, access denied, unavailable). No live browsing; the "screenshot" is a rendered browser-chrome preview, not a captured image file |
| (e) | Domain intelligence (registrar, dates, status, abuse/legal email, DNS, NS, MX, IP, hosting, ASN, CDN, TLS issuer/validity) | Simulated | `src/lib/enrich.ts` | All fields populated from synthetic fixtures; domain age computed against 21 Dec 2026. Historical DNS/IP not included |
| (f) | Blacklisted domain identification with source, date, category, confidence; verdicts Confirmed Blacklisted / Reported / Suspected / Not Found / Unknown | Simulated | `src/lib/enrich.ts`, `src/lib/intel.ts` | Verdict derived from the demo intel DB / suspected-infrastructure flag; shown as an indicator, never a final finding |
| (g) | Payment mode and payment infrastructure intelligence; 16 payment red flags; no actual payment | Simulated | `src/lib/payment.ts`, `src/lib/sample-data.ts` | Modes, gateway, gateway domain, beneficiary visibility, UPI IDs, QR payload and decoded QR; all 16 red flags evaluated (section 4) |
| (h) | Payment Risk Score with configurable weighted rules | Implemented | `src/lib/payment.ts`, `src/lib/scoring-config.ts`, `/rules` | Payment Risk % = weighted triggered ÷ weighted enabled payment rules × 100 (0 when no payment mode observed) |
| (i) | Website risk & red-flag assessment (domain, content, payment, intelligence categories) | Implemented | `src/lib/score.ts`, `src/lib/scoring-config.ts` | 37 rules across the four categories, each with triggered/applicable state and an explanation |
| (j) | Red-flag percentage / risk score: count, applicable criteria, weighted score, percentage, level, reasons | Implemented | `src/lib/score.ts`, `src/app/queue/[id]/page.tsx` | Shows triggered / applicable counts, weighted triggered / weighted applicable, score, level |
| (k) | Website type / fraud type identification | Implemented (rule-based) | `src/lib/classify.ts`, `FRAUD_CATEGORIES` in `scoring-config.ts` | Keyword rules over complaint text, category, domain, claimed brand and captured text; 22 selectable categories including "Requires Further Examination" |
| (l) | Human verification of classification | Implemented | `src/app/api/verify/route.ts`, `src/app/queue/[id]/page.tsx` | Accept, reject, override / select another category, Requires Further Examination, Benign / False Positive, remarks (≤ 2000 chars), confirm individual red flags, "Save review" separately from confirmation |
| (m) | Infrastructure correlation (related domains, clusters, shared NS/SSL, redirects, payment infrastructure) | Implemented | `src/lib/graph.ts`, `src/app/graph/page.tsx`, `src/app/api/graph/route.ts` | Graph of domains ↔ IP, nameserver, TLS serial, redirect host, UPI; union-find clusters; shared infrastructure feeds the `dom_shared_cluster` flag |
| (n) | Capture payment and website evidence | Partial | `src/lib/inspect.ts`, `src/lib/payment.ts`, evidence detail page | URL, final URL, time, title, visible text, payment modes, gateway domain, UPI IDs, QR payload, intel source reference, SHA-256. Evidence is held in memory, not written to disk; no HTML/metadata file is stored |
| (o) | Draft Section 79(3)(b) notices; DOCX, PDF | Implemented (gated) | `src/lib/notice.ts`, `src/app/api/notice/route.ts`, `src/app/notices/[id]/page.tsx` | Uses the officer-verified category and remarks; DRAFT watermark "NOT FOR ISSUE"; downloads HTML and Word-compatible `.doc` (not native `.docx`); PDF via Print / Save as PDF |
| (p) | Periodic monitoring and alerts; export CSV/XLSX | Simulated / Partial | `src/app/api/monitoring/route.ts`, `src/app/monitoring/page.tsx`, `src/app/api/export/route.ts` | Manual "Re-check now"; scripted demo changes: UPI rotation on `taskpay-checkout.shop` (critical), new redirect on `nse-wealthgrow.live`, site down on `earn-daily-tasks.xyz`. No scheduler. Export is CSV only |

### 3.1 Expected outputs (section C of the requirement document)

`triageCsv()` in `src/lib/notice.ts` exports exactly the 24 listed columns: Complaint ID, URL, Final URL, Domain, Website Type, Fraud Type (officer category if set), Blacklist Status, Blacklist Source, Domain Age, Hosting/IP, Payment Mode, Payment Gateway, Anonymous Transfer, Suspicious Payment Indicator, Payment Red Flags, Website Red Flags, Red-Flag Percentage, Risk Level, AI Confidence, Evidence Available, Human Verification, Reviewer Remarks, Action Recommended, Date/Time. Values are quoted and escaped for CSV.

### 3.2 Key conditions (section D)

| Condition | How the demo addresses it |
|---|---|
| Fully local application | Next.js app with in-memory state; no runtime network dependencies |
| Local AI/LLM for complaint analysis | **Not included** — deterministic keyword/pattern rules stand in for the local LLM |
| Explainability | Every flag carries an explanation; extraction keeps source spans; score formula shown on the record |
| Evidence preservation | SHA-256 of evidence capture, uploaded file and rows; hash-chained audit log |
| Human-in-the-loop | Notice locked until officer verification is Confirmed |
| Passive analysis, no credentials/payments | Inspection is a fixture-based simulation; failures recorded without bypass |
| Configurable scoring | `/rules` edits weights (0–20), enables/disables rules, changes thresholds, recalculates all records |
| Extensible rules/categories | Rules and categories are data in `scoring-config.ts` |

---

## 4. Payment red flags (16) — `paymentRules` in `src/lib/scoring-config.ts`

| ID | Red flag | Default weight |
|---|---|---|
| p01 | Anonymous fund transfer mechanisms | 7 |
| p02 | Payment instructions directing users to personal/individual bank accounts | 9 |
| p03 | Payment to unrelated third-party accounts | 8 |
| p04 | UPI IDs inconsistent with the claimed business/entity | 8 |
| p05 | Multiple unrelated UPI IDs/accounts | 7 |
| p06 | Payment links redirecting to unknown or suspicious domains | 8 |
| p07 | Suspicious or unidentified payment gateways | 7 |
| p08 | Illegal or unauthorised payment gateway integration | 8 |
| p09 | Payment gateway/domain mismatch | 8 |
| p10 | Payment pages hosted on a different suspicious domain | 8 |
| p11 | Cryptocurrency-only or difficult-to-trace payment requests | 8 |
| p12 | Requests for payment through gift cards/vouchers | 7 |
| p13 | QR codes with unidentified beneficiary information | 8 |
| p14 | Payment methods inconsistent with the claimed nature of business | 6 |
| p15 | Repeated changes in payment identifiers | 7 |
| p16 | Payment details embedded in images/text rather than through a recognised payment interface | 6 |

A payment flag only triggers if the rule is enabled **and** the site shows at least one payment mode.

**Payment Risk % = round( Σ weight of triggered payment flags ÷ Σ weight of enabled payment flags × 100 )**

---

## 5. Website red flags (37) and weighted risk score — `rules` in `src/lib/scoring-config.ts`

**Domain & Infrastructure (9):** recently registered < 90 days (8) · registration unavailable/privacy protected (4) · suspicious or changing infrastructure (6) · malicious hosting/IP (9) · multiple suspicious domains on common infrastructure (7) · look-alike/typosquatting (9) · blacklist match (10) · suspicious SSL/certificate (5) · frequent DNS/IP changes (5).

**Website Content (11):** misleading claims (7) · fake government/financial identity (10) · unrealistic offers (7) · urgent payment demands (6) · requests for sensitive information (8) · fake support/contact (5) · fake login/credential page (9) · inconsistent branding/domain (6) · suspicious redirects (6) · new site with high-risk content (7) · content matching previously reported fraud (8).

**Payment (10):** anonymous fund transfer (8) · personal account/UPI for commercial claims (9) · unrelated beneficiary (8) · suspicious gateway (7) · illegal/unauthorised gateway (8) · payment-domain mismatch (8) · crypto-only (8) · gift-card request (7) · suspicious QR/payment link (8) · multiple unexplained payment identifiers (7).

**Intelligence Correlation (7):** previous NCRP complaints (8) · previous internal reports (7) · previous blocking/takedown (9) · association with blacklisted domains (9) · association with known malicious infrastructure (8) · similarity to known fraudulent websites (8) · repeated payment identifiers (8).

**Risk score formula (`scoreRecord` in `src/lib/score.ts`):**

```
Risk score = round( Σ weight of triggered applicable rules
                    ÷ Σ weight of applicable rules × 100 )
```

- A rule is *applicable* only if enabled and its data is available (e.g. domain age needs a creation date; payment rules need a payment mode).
- Whitelisted (allow-listed) domains get a fixed score of **4** and fraud rules are not applied as a finding.
- Red-flag percentage equals the risk score.

**Default thresholds:** Medium ≥ 25, High ≥ 50, Critical ≥ 75 (below 25 = Low).

**Recommended action:** Critical → Notice, High → Block, Medium → Verify, Low → Monitor; whitelisted → Monitor. These are recommendations for the officer only.

---

## 6. Synthetic demo data (`src/lib/sample-data.ts`)

- **14 synthetic Tamil Nadu complaints**, IDs `NCRP-TN-2026-44101` … `44114`, with district, category, Crime Additional Information, suspect details and amount.
- **Domain fixtures** include `nse-wealthgrow.live`, `onlinesbi-kyc-verify.com`, `tnesevai-refund.in`, `taskpay-checkout.shop`, `earn-daily-tasks.xyz`, `tnpsc-recruitment-portal.com`, `secure-hdfc-login.net`, `hdfc-netbanking-secure.top`, and the allow-listed `tnpsc.gov.in` and `onlinesbi.sbi`. Four fixtures demonstrate capture failures: CAPTCHA, geo-block, expired domain, DNS failure.
- **Local intelligence DB** (`src/lib/intel.ts`): previously reported, blacklisted, under-monitoring, previously actioned and whitelisted domains, plus UPI IDs and a Telegram handle, each with a source label.
- **Demo upload CSV** (`/api/intake/template`): the 14 complaints plus a duplicate of `44101`, a row missing Complaint ID and Crime Additional Information (rejected), and one upload-only complaint (`chennai-intern-hub.xyz`).
- Domains uploaded that have no fixture get a generated demo capture and default enrichment.

---

## 7. Safeguards

- **Human verification gate:** `POST /api/notice` returns **423 Locked** unless `review.verification === "Confirmed"`. Saving a review without confirming keeps it Pending; a rejected decision sets Rejected; changing verification away from Confirmed removes any existing draft notice.
- **DRAFT marking:** notices carry a DRAFT watermark and "DRAFT — NOT FOR ISSUE", state that AI output is decision support only, and show both the officer-verified category and the AI recommendation marked "not conclusive".
- **Passive inspection:** no live site access, no CAPTCHA solving, no bypass of geo-blocks, no credential submission, no payment.
- **Integrity:** SHA-256 for uploaded files, complaint rows and evidence captures; audit entries chained as `SHA-256(prevHash | time | actor | action | entity | detail)` starting from a genesis hash of 64 zeros (last 2,000 entries kept).
- **Session isolation:** each browser gets its own in-memory state via an HttpOnly, SameSite=Lax cookie (`src/lib/session.ts`).
- **Input limits:** 2 MB upload, 500 rows, XLSX expansion limits, JSON body limits, per-session rate limits (HTTP 429), sanitised download filenames, HTML escaping in notices.
- **Visible demo banner** on every screen.

---

## 8. Known limitations (demo scope)

- No local LLM: extraction and classification use deterministic patterns and keyword rules.
- Website inspection, domain intelligence, blacklist checks and monitoring changes are synthetic fixtures, not live or authorised sources.
- Evidence and state are in memory only; nothing is persisted to disk and there is no officer login or role-based access control.
- Notice downloads are HTML and `.doc` (Word-compatible HTML); PDF is produced through the browser's Print / Save as PDF. Monitoring has no scheduler, and export is CSV only.
- The scoring-rules recalculation treats shared infrastructure as shared IP only, whereas the patrol run also considers shared nameservers and UPI IDs.

---

## 9. 3-minute hackathon judge demo script

| Time | Step | What to say / show |
|---|---|---|
| 0:00–0:20 | Open http://localhost:3002 (Command Desk) | "Kaval AI Patrol automates daily NCRP cyber-patrolling for the Cyber Crime Wing. All data is synthetic and AI output is decision support only." Point to the three-step judge panel. |
| 0:20–0:45 | **NCRP Intake** | Click to load the synthetic TN batch (14 complaints) and show the file SHA-256. Optionally download the demo CSV and upload it to show a duplicate Complaint ID and a rejected empty row. |
| 0:45–1:15 | **Agentic Patrol** | Start the patrol. Narrate the orchestrator handing work to the Extraction, Correlation, Inspection, Enrichment, Payment Intelligence and Scoring & Classification agents in the live feed; point out a recorded capture failure (e.g. CAPTCHA or DNS failure). |
| 1:15–1:50 | **Triage Queue → evidence detail** | Filter by Critical/High. Open a top record: highlighted complaint spans, intel status (e.g. Blacklisted / Previously Actioned), redirect chain, evidence snapshot with SHA-256, domain intelligence, the 16 payment red flags and the weighted score formula. |
| 1:50–2:15 | **Officer verification gate** | Show the notice is locked. Choose *Accept AI classification* (or override), confirm red flags, add a remark, and confirm verification. The gate turns to verified and the notice unlocks. |
| 2:15–2:30 | **Draft notice** | Open the DRAFT Section 79(3)(b) notice with the officer-verified category; show Print / Save as PDF, HTML and DOC downloads. |
| 2:30–2:50 | **Infrastructure & Monitoring** | Show clusters of domains sharing IP / nameserver / UPI; on Monitoring, re-check `taskpay-checkout.shop` to trigger the UPI-rotation alert. |
| 2:50–3:00 | **Scoring Rules, Export & Audit** | Change a weight and recalculate; export the triage CSV; end on the hash-chained Audit Log showing every agent and officer action. |

---

## 10. Build verification (build machine, Node 24.24.0, npm 11.21.2)

| Command | Result |
|---|---|
| `npm install` | exit 0, 358 packages, 0 vulnerabilities |
| `npm run build` | exit 0, 25 routes generated |
| `npx tsc --noEmit` | exit 0 after the build (before the first build it reports `LayoutProps` missing, because Next.js generates that type into `.next/types` during `next build`) |
