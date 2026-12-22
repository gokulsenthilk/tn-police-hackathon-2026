# Kaval AI Honeypot — Track 3 (TN Police Hackathon 2026)

**Agentic AI-Powered Interactive Honeypots for Cybercrime Suspect Identification and Profiling**

Kaval AI Honeypot is a local-first, investigator-controlled multi-agent cybercrime honeypot command center built for the **Tamil Nadu Police Cyber Crime Wing (TN Police Hackathon 2026 — Track 3)**. It coordinates four specialised AI agents across messaging platforms and fraudulent e-commerce storefronts to passively elicit payment rails, contact identifiers, and cross-platform links while enforcing strict non-entrapment and mandatory human-in-the-loop controls.

---

## Quick Start (Runs 100% Locally on Port 3003 — Zero API Keys Required)

```bash
npm install
npm run dev
```

Open **http://localhost:3003** in your browser.

For a production build:
```bash
npm run build
npm run start
```

---

## Built-In Authorised E-Commerce Test Storefronts

To demonstrate **Agent 2 (Adaptive E-Commerce Interaction Agent)** across two differently structured websites without relying on external hosts:
- **Test Store A** (`http://localhost:3003/test-stores/store-a`): *Chennai Electronics Mega Deal* — Classic multi-step Catalog → Cart → Direct UPI/IMPS Checkout + Seller Enquiry Form.
- **Test Store B** (`http://localhost:3003/test-stores/store-b`): *TN Flash Luxury Watches* — Single-page urgency countdown + Instant QR/UPI Modal + WhatsApp Order Desk & Telegram VIP Handle.

---

## Folder Structure

```text
03-interactive-honeypots/
├── package.json                 # Next.js 15 + React 19 + Tailwind CSS v4 (port 3003)
├── README.md                    # Quick start & live webhook connector setup
├── DOCUMENTATION.md             # Full architecture, Section A–F matrix, safeguards & judge script
└── src/
    ├── lib/
    │   ├── types.ts             # Domain types for Cases, 6 Connectors, 4 Agents, Dossiers, Audit
    │   ├── crypto.ts            # SHA-256 hashing & IST time formatter
    │   ├── extraction.ts        # Agent 3: NER indicator extraction, MO classifier & correlation engine
    │   ├── persona-agent.ts     # Agent 1: Dynamic non-entrapment Persona & Conversation Agent
    │   ├── ecommerce-agent.ts   # Agent 2: Adaptive DOM & communication-interface inspector
    │   ├── seed-data.ts         # Synthetic Tamil Nadu cybercrime cases, conversations & dossiers
    │   └── store.tsx            # Client state provider, HITL controls & SHA-256 evidence exporter
    ├── components/
    │   ├── TopBanner.tsx        # Sticky DEMO / Test Harness banner + live IST clock
    │   ├── Sidebar.tsx          # TN Police Cyber Crime Wing navigation
    │   ├── OverviewView.tsx     # Command Desk & 4-Agent Mesh overview
    │   ├── ConversationsView.tsx# Live multi-platform chat, Scammer Simulator & Officer Takeover
    │   ├── EcommerceView.tsx    # Agent 2 adaptive runner for Store A & Store B
    │   ├── CorrelationView.tsx  # Interactive SVG Cross-Platform Correlation Graph & Officer Review
    │   ├── ProfilesView.tsx     # Agent 4 Suspect Dossiers & DRAFT HTML / JSON / CSV SHA-256 Export
    │   ├── CasesConnectorsView.tsx # Case intake & 6-Platform Connector Registry
    │   └── AuditLogView.tsx     # Append-only SHA-256 hash-chained Audit Log
    └── app/
        ├── page.tsx             # Main Command Center SPA
        ├── test-stores/
        │   ├── store-a/page.tsx # Built-in Authorised Test Store A (Multi-step)
        │   └── store-b/page.tsx # Built-in Authorised Test Store B (Single-page Flash-Deal)
        └── api/
            ├── health/route.ts
            ├── webhooks/telegram/route.ts  # Real Telegram Bot API webhook + Simulated fallback
            ├── webhooks/whatsapp/route.ts  # Real Meta WhatsApp Cloud API webhook + Simulated fallback
            └── ecommerce/inspect/route.ts  # Server-side Agent 2 live DOM inspection endpoint
```

---

## Connecting Real Telegram & WhatsApp Test-Bot Webhooks

By default, Kaval AI Honeypot runs transparently in **Simulated Test Harness** mode (clearly badged in the top bar and Connectors tab per Section D.1 & D.10). To switch Telegram and/or WhatsApp to **Live Test Account Mode**:

1. Create `.env.local` in the project root:
   ```env
   # Telegram Bot API (create an authorised test bot via @BotFather)
   TELEGRAM_BOT_TOKEN=your_test_bot_token_here

   # Meta WhatsApp Cloud API (authorised test phone number from Meta Developer Console)
   WHATSAPP_ACCESS_TOKEN=your_meta_cloud_api_token
   WHATSAPP_PHONE_NUMBER_ID=your_test_phone_number_id
   WHATSAPP_VERIFY_TOKEN=kaval-ai-honeypot-verify
   ```
2. Expose port `3003` via HTTPS (e.g. `ngrok http 3003` or Cloudflare Tunnel).
3. Register the webhooks:
   - **Telegram**: `curl -X POST "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook?url=https://<your-tunnel>/api/webhooks/telegram"`
   - **WhatsApp**: In Meta App Dashboard → WhatsApp → Configuration, set Callback URL to `https://<your-tunnel>/api/webhooks/whatsapp` and Verify Token to `kaval-ai-honeypot-verify`.
4. Verify live readiness at `GET http://localhost:3003/api/health`.

Instagram, Facebook Messenger, and X connectors are explicitly reported as **Pending Approval** or **Restricted** until platform app review / API tier credentials are provisioned.
