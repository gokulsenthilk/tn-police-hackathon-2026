import type { IntelStatus } from "./types";

export interface IntelEntry {
  value: string;
  kind: "domain" | "url" | "upi" | "handle" | "phone";
  status: Exclude<IntelStatus, "New">;
  source: string;
  notes: string;
  brands?: string[];
}

export const INTEL_DB: IntelEntry[] = [
  {
    value: "wealthgrow-nse.live",
    kind: "domain",
    status: "Previously Reported",
    source: "NCRP historical extract · Nov 2026",
    notes: "Fake NSE wealth desk reported from Coimbatore.",
    brands: ["nse", "wealthgrow"],
  },
  {
    value: "secure-hdfc-login.net",
    kind: "domain",
    status: "Blacklisted",
    source: "CCW internal block list + CERT-In advisory feed (demo)",
    notes: "Credential phishing kit impersonating HDFC net banking.",
    brands: ["hdfc"],
  },
  {
    value: "taskpay-checkout.shop",
    kind: "domain",
    status: "Under Monitoring",
    source: "CCW patrol watchlist",
    notes: "UPI mule checkout observed in task-scam cluster.",
  },
  {
    value: "tnesevai-refund.in",
    kind: "domain",
    status: "Previously Actioned",
    source: "Prior Section 79 notice · Madurai",
    notes: "Look-alike TNeGA e-Sevai refund portal. Takedown requested.",
    brands: ["tnesevai", "esevai"],
  },
  {
    value: "onlinesbi.sbi",
    kind: "domain",
    status: "Whitelisted",
    source: "Authorised benign allow-list",
    notes: "Official State Bank of India internet banking host.",
    brands: ["sbi", "onlinesbi"],
  },
  {
    value: "tnesevai.tn.gov.in",
    kind: "domain",
    status: "Whitelisted",
    source: "Authorised benign allow-list",
    notes: "Official Tamil Nadu e-Sevai portal.",
    brands: ["tnesevai"],
  },
  {
    value: "nseindia.com",
    kind: "domain",
    status: "Whitelisted",
    source: "Authorised benign allow-list",
    notes: "Official National Stock Exchange site.",
    brands: ["nse", "nseindia"],
  },
  {
    value: "tnpsc.gov.in",
    kind: "domain",
    status: "Whitelisted",
    source: "Authorised benign allow-list",
    notes: "Official Tamil Nadu Public Service Commission portal.",
    brands: ["tnpsc"],
  },
  {
    value: "mule.collect@oksbi",
    kind: "upi",
    status: "Previously Reported",
    source: "Payment intelligence register",
    notes: "Repeated mule VPA in QR checkout complaints.",
  },
  {
    value: "quickcash.help@ybl",
    kind: "upi",
    status: "Under Monitoring",
    source: "Payment intelligence register",
    notes: "UPI ID seen on task-scam landing pages.",
  },
  {
    value: "earnwithpriya",
    kind: "handle",
    status: "Previously Reported",
    source: "Social indicator register",
    notes: "Telegram recruiter handle in job-task complaints.",
  },
  {
    value: "hdfc-netbanking-secure.com",
    kind: "domain",
    status: "Previously Reported",
    source: "NCRP historical extract",
    notes: "Earlier .com variant of HDFC look-alike kit.",
    brands: ["hdfc"],
  },
];

export const BRAND_WATCHLIST = [
  { brand: "sbi", official: ["onlinesbi.sbi", "sbi.co.in"] },
  { brand: "hdfc", official: ["hdfcbank.com", "netbanking.hdfcbank.com"] },
  { brand: "nse", official: ["nseindia.com"] },
  { brand: "tnesevai", official: ["tnesevai.tn.gov.in"] },
  { brand: "esevai", official: ["tnesevai.tn.gov.in"] },
  { brand: "tnpsc", official: ["tnpsc.gov.in"] },
  { brand: "incometax", official: ["incometax.gov.in"] },
];
