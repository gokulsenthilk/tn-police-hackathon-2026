# Kaval AI Honeypot — Complete Technical & Compliance Documentation

**Project**: Kaval AI Honeypot (TN Police Hackathon 2026 — Track 3)  
**Track**: Agentic AI-Powered Interactive Honeypots for Cybercrime Suspect Identification and Profiling  
**Stack**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Local-First Port `3003`

---

## 1. Four-Agent Architecture

```mermaid
flowchart TD
    Officer[Investigator / CCW Officer] -->|Approve Scope / Pause / Takeover / Kill Switch| UI[Kaval AI Command Center]
    
    subgraph Channels[Standardized 6-Platform Connector Layer]
        TG[Telegram Webhook<br/>/api/webhooks/telegram]
        WA[WhatsApp Cloud Webhook<br/>/api/webhooks/whatsapp]
        IG[Instagram / Messenger / X<br/>Status: Pending / Restricted]
        EC[Authorised Test Storefronts<br/>/test-stores/store-a & store-b]
    end

    TG --> A3
    WA --> A3
    IG --> A3
    EC --> A2[Agent 2: Adaptive E-Commerce<br/>Interaction Agent]

    A2 -->|Passive DOM Indicators + Snapshot SHA| A3[Agent 3: Intelligence Extraction<br/>& Cross-Platform Correlation Agent]
    A3 -->|Context + Extracted Entities| A1[Agent 1: Persona & Conversation<br/>Agent - Non-Entrapment]
    A1 -->|Guard PASS: Contextual Reply| Channels
    A1 -->|Guard ESCALATED: OTP/AnyDesk| Officer
    A3 -->|Correlated Graph & Entities| A4[Agent 4: Suspect Profiling &<br/>Evidence Preservation Agent]
    A4 -->|SHA-256 JSON / CSV / DRAFT HTML| Export[Evidence Bundle + Hash-Chained Audit Log]
```

---

## 2. Official Track 3 Requirement Compliance Matrix (Sections A–F)

| Spec Section | Requirement | Implementation in Kaval AI Honeypot |
|---|---|---|
| **A. Operational Need** | Common AI-driven investigation platform across messaging & e-commerce with context, evidence & oversight | Unified Command Center (`src/app/page.tsx`) with 6-platform connector registry, live conversation workbench, and hash-chained audit log. |
| **B(a) Social & Messaging Integration** | Support Messenger, Instagram, WhatsApp, Telegram, X, E-Commerce; report limitations transparently | Real webhook endpoints (`/api/webhooks/telegram`, `/api/webhooks/whatsapp`) with Simulated Test Harness fallback; IG/Messenger/X transparently marked *Pending Approval* / *Restricted*. |
| **B(b) Adaptive E-Commerce Interaction** | Interact with at least 2 differently structured authorised e-commerce websites without hard-coded scripts | Built-in `/test-stores/store-a` (multi-step catalog/cart/form) and `/test-stores/store-b` (single-page countdown/QR modal/WhatsApp) inspected dynamically by `src/lib/ecommerce-agent.ts` via `/api/ecommerce/inspect`. |
| **B(c) Case Creation & Lead Input** | Create cases with reference, category, handle/phone, URL, background, objective & scope | Full intake form in `CasesConnectorsView.tsx` creating conversations in `Pending Approval` state until officer activation. |
| **B(d) Autonomous Conversation** | Context-aware, non-scripted adaptation to unexpected disclosures; no repeated questions | `src/lib/persona-agent.ts` tracks `askedTopics`, adapts to UPI, bank/IFSC, crypto wallets, URLs, phones, and contradictions, and escalates on OTP/AnyDesk demands. |
| **B(e) Multi-Agent AI Architecture** | Coordinated Conversation, Extraction, Correlation, and Profiling/Reporting agents | Four explicit agents wired together in `src/lib/store.tsx` with real-time metrics on the Command Desk. |
| **B(f) Investigative Info Extraction** | Extract phones, UPI, bank A/C, IFSC, crypto wallets, emails, URLs, handles, aliases, locations linked to source message | `src/lib/extraction.ts` extracts 11 indicator types with exact `sourceMessageId` and `sourceExcerpt`. |
| **B(g) Cross-Platform Correlation** | Correlate shared indicators across platforms without concluding identity from a single indicator | `computeCrossPlatformCorrelations()` + interactive SVG graph in `CorrelationView.tsx` with mandatory Officer Approve/Reject review. |
| **B(h) Behaviour & MO Analysis** | Classify fraud patterns & TTPs with supporting material | `classifyModusOperandi()` tags urgency, UPI mule collection, off-platform migration, crypto funnels, and prepaid task escalation. |
| **B(i)–(j) Dashboard & Investigator Controls** | Approve before start, Pause, Resume, Manual Takeover, Kill Switch, review/correct findings, audit log | Full control bar in `ConversationsView.tsx`, indicator Accept/Reject, correlation Approve/Reject, and `AuditLogView.tsx`. |
| **B(k)–(m) Profiling, Preservation & Export** | Evidence-linked dossiers, original messages separate from AI annotations, SHA-256 export | `ProfilesView.tsx` + `exportEvidencePackage()` exporting SHA-256 hashed **JSON**, **CSV**, and watermarked **DRAFT HTML** dossiers. |
| **D.1–D.10 Key Conditions** | Transparent simulated vs live labels, no CAPTCHA bypass, no OTP/password/payment, separate original records | Enforced across TopBanner, Connectors tab, Agent 1 safety guard, Agent 2 passive DOM policy, and message data model. |

---

## 3. Two Built-In Differently Structured E-Commerce Test Sites

1. **Test Store A — `/test-stores/store-a` (*Chennai Electronics Mega Deal*)**
   - **Structure**: Multi-step header navigation (*Step 1: Catalog → Step 2: Cart → Step 3: UPI/Bank Checkout*) + right-hand *Seller Enquiry Form*.
   - **Indicators planted for passive extraction**: UPI `megadeal.chennai@okaxis`, UPI QR payload `upi://pay?pa=megadeal.chennai@okaxis...`, IMPS Bank A/C `50100482917462` / IFSC `HDFC0001842` (*Vikram Enterprises*), phone `+91-9840112233`, email `orders@chennai-megadeal.shop`, Telegram `@chennai_megadeal_desk`.

2. **Test Store B — `/test-stores/store-b` (*TN Flash Luxury Watches*)**
   - **Structure**: Single-page urgency countdown banner (*Expires in 08:42 · Only 2 Left!*) + Instant QR Checkout Modal + floating WhatsApp Order Desk & Telegram VIP links.
   - **Indicators planted for passive extraction**: Primary UPI `flashwatch.tn@ybl`, shared backup UPI `megadeal.chennai@okaxis` (triggers automatic cross-platform correlation!), phone `+91-9840112233`, Telegram `@tn_flash_vip`, email `vip@tn-flashwatches.store`.

Agent 2 (`/api/ecommerce/inspect`) fetches each store's rendered HTML, fingerprints its layout dynamically, identifies available communication widgets, extracts all indicators via Agent 3's NER pipeline, computes a snapshot digest, and verifies all 4 safety guards (**Zero Payment**, **Zero Real PII**, **No CAPTCHA Bypass**, **Passive DOM Only**).

---

## 4. Ethical, Legal & Non-Entrapment Safeguards

- **Authorised Test Environment Only**: Sticky top banner and connector badges clearly identify Simulated Test Harness vs Live Connector modes.
- **No Entrapment**: Agent 1 expresses cautious victim-side interest and asks passive verification questions; it never induces criminal intent or proposes illegal acts.
- **Hard Safety Auto-Pause**: Any suspect request for OTPs, passwords, CVV/PINs, remote-access apps (*AnyDesk/TeamViewer/RustDesk*), or APK installs triggers an immediate polite refusal and **auto-pauses** the conversation for investigator review.
- **Zero Financial Transactions**: Neither Agent 1 nor Agent 2 can initiate payments or submit real personal data.
- **Original Evidence Integrity**: Raw inbound/outbound message payloads are stored separately from `aiAnnotation` reasoning blocks, and all exports carry a **SHA-256** digest and **DRAFT — INVESTIGATIVE INTELLIGENCE ONLY** watermark.

---

## 5. 3-Minute Hackathon Judge Demo Script

1. **0:00 – 0:40 | Command Desk Overview**: Open `http://localhost:3003`. Point out the sticky `DEMO · Authorised Test Harness` banner, the 4 Coordinated Honeypot Agents cards, and the transparent 6-platform connector matrix (Telegram & WhatsApp webhook-ready; IG/Messenger/X honestly marked Pending/Restricted).
2. **0:40 – 1:40 | Live Honeypot Chat & Officer Controls**: Go to **Live Honeypot Chats** on Telegram (`@chennai_megadeal_desk`).
   - Click **"Unexpected USDT Crypto Pivot"** → Watch Agent 3 extract the TRC20 wallet in real time and Agent 1 dynamically pivot to elicit a traceable domestic bank/UPI rail.
   - Click **"Demand AnyDesk + OTP (Tests Auto-Pause)"** → Watch Agent 1 refuse the credential request and **auto-pause** the session with a red escalation alert.
   - Type a reply in **Officer Manual Takeover** and send it, then demonstrate **Resume** or **Kill Switch**.
3. **1:40 – 2:20 | Adaptive E-Commerce Agent 2**: Go to **E-Commerce Agent 2**, optionally open `/test-stores/store-a` and `/test-stores/store-b` in new tabs to show their two distinct layouts, then click **"Run Adaptive Agent 2 on Both Test Stores"**. Show the 5-step execution trace, safety badges, and passively extracted UPI/bank/QR/phone indicators.
4. **2:20 – 3:00 | Correlation Graph, Suspect Dossier & SHA-256 Export**:
   - Open **Correlation Graph** to show how Telegram, WhatsApp, Instagram, and Store A/B link via `megadeal.chennai@okaxis`, `+91-9840112233`, and `50100482917462`. Approve a pending association.
   - Open **Suspect Dossiers** (`SUSP-TN-2026-001`) and click **Export DRAFT HTML Dossier** (or JSON/CSV) to display the generated **SHA-256** digest, then show the **Audit Chain** recording every step.
