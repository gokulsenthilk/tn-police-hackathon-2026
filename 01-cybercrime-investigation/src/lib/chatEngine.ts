import {
  computeCallRankings,
  computeFinancialPatterns,
  computeTimelineAndCorrelations,
  deriveInvestigativeSteps,
  deriveLegalProvisions,
  findCrossCaseLinks,
} from "./analytics";
import { formatInr } from "./crypto";
import { buildCryptoWorkbench, networkLabel } from "./cryptoWorkbench";
import { buildFinancialWorkbench, holdBadgeLabel } from "./financialWorkbench";
import {
  BankInfoRequest,
  ChatMessage,
  Citation,
  DocTemplateType,
  InvestigationCase,
} from "./types";

export function detectLanguage(text: string): "en" | "ta" | "mixed" {
  const hasTamil = /[\u0B80-\u0BFF]/.test(text);
  const hasLatin = /[A-Za-z]/.test(text);
  if (hasTamil && hasLatin) return "mixed";
  if (hasTamil) return "ta";
  return "en";
}

function getFileHash(c: InvestigationCase, fileName: string): string {
  return c.files.find((f) => f.fileName === fileName)?.sha256 || "pending";
}

export interface ChatEngineOutput {
  content: string;
  language: "en" | "ta" | "mixed";
  citations: Citation[];
  isLegalAdvisory?: boolean;
  suggestedDocType?: DocTemplateType;
  triggerLegalPanel?: boolean;
}

export function runDeterministicInvestigationQuery(params: {
  query: string;
  activeCase: InvestigationCase;
  allCases: InvestigationCase[];
  previousMessages: ChatMessage[];
  requests?: BankInfoRequest[];
}): ChatEngineOutput {
  const { query, activeCase, allCases, previousMessages, requests = [] } = params;
  const lang = detectLanguage(query);
  const isTamil = lang === "ta" || lang === "mixed";
  const q = query.toLowerCase();

  const crossLinks = findCrossCaseLinks(allCases, activeCase.id);
  const rankings = computeCallRankings(activeCase);
  const fin = computeFinancialPatterns(activeCase);
  const timeline = computeTimelineAndCorrelations(activeCase, 15);
  const citations: Citation[] = [];

  const pushCit = (cit: Citation) => {
    if (!citations.some((x) => x.fileName === cit.fileName && x.rowNumber === cit.rowNumber && x.caseId === cit.caseId)) {
      citations.push(cit);
    }
  };

  // 1. Check for explicit out-of-scope / absent data (FR-7.4: never guess or fabricate)
  const absentTopics = [
    "passport",
    "flight",
    "airline",
    "immigration",
    "instagram",
    "facebook",
    "whatsapp chat",
    "crypto wallet seed",
    "பாஸ்போர்ட்",
    "விமானம்",
  ];
  if (absentTopics.some((t) => q.includes(t))) {
    return {
      language: lang,
      citations: [],
      content: isTamil
        ? `தரவு இல்லை (FR-7.4): ${activeCase.crimeNumber} வழக்கின் ஆவணங்களில் நீங்கள் கேட்ட விவரம் (பாஸ்போர்ட் / விமானம் / சமூக வலைதள உரையாடல்) பதிவு செய்யப்படவில்லை. இந்த அமைப்பு ஆதாரம் இல்லாத தகவல்களை ஒருபோதும் யூகிக்கவோ உருவாக்கவோ செய்யாது.\n\nதற்போது இந்த வழக்கில் உள்ள ஆவணங்கள்: ${activeCase.files.filter((f) => f.status === "PARSED").map((f) => f.fileName).join(", ")}.`
        : `Insufficient Case Data (FR-7.4 Refusal): The records ingested for ${activeCase.crimeNumber} do not contain passport, flight, immigration, or encrypted chat-content records. Kaval AI Investigator does not guess or fabricate records, numbers, names, or dates.\n\nAvailable parsed evidence in this case: ${activeCase.files.filter((f) => f.status === "PARSED").map((f) => f.fileName).join(", ")}.`,
    };
  }

  // 2. Document generation trigger from chat (FR-12.1)
  if (
    q.includes("generate") ||
    q.includes("draft") ||
    q.includes("notice") ||
    q.includes("requisition") ||
    q.includes("நோட்டீஸ்") ||
    q.includes("அறிக்கை உருவாக்கு")
  ) {
    let docType: DocTemplateType = "INVESTIGATION_REPORT";
    let label = "Investigation Summary Report";
    if (q.includes("airtel") || q.includes("jio") || q.includes("telecom") || q.includes("cdr") || q.includes("caf")) {
      docType = "TELECOM_NOTICE_94_BNSS";
      label = "Section 94 BNSS Telecom Requisition Notice";
    } else if (q.includes("bank") || q.includes("freeze") || q.includes("hdfc") || q.includes("icici") || q.includes("sbi")) {
      docType = "BANK_FREEZE_NOTICE_94_BNSS";
      label = "Section 94/106 BNSS Bank Freeze & KYC Notice";
    } else if (q.includes("email") || q.includes("mail")) {
      docType = "EMAIL_DRAFT";
      label = "Plain-Text Official Email Draft";
    }
    const primaryFile = activeCase.files.find((f) => f.status === "PARSED");
    if (primaryFile) {
      pushCit({
        id: `cit-doc-${primaryFile.id}`,
        caseId: activeCase.id,
        crimeNumber: activeCase.crimeNumber,
        fileName: primaryFile.fileName,
        rowNumber: 1,
        recordType: primaryFile.assignedType,
        excerpt: `Source file SHA-256: ${primaryFile.sha256.slice(0, 16)}… (${primaryFile.rowsRead} rows)`,
        fileSha256: primaryFile.sha256,
      });
    }
    return {
      language: lang,
      citations,
      suggestedDocType: docType,
      content: isTamil
        ? `ஆவண வரைவு தயார் (FR-12.1): **${label}** உருவாக்க அனைத்து வழக்கின் தரவுகளும் (${activeCase.crimeNumber}) சேகரிக்கப்பட்டுள்ளன. கீழே உள்ள "ஆவண வரைவு திறக்க" பொத்தானை அழுத்தி DRAFT ஆவணத்தை ஆய்வு செய்து பதிவிறக்கவும். (மின்னஞ்சல்கள் தானாக அனுப்பப்படாது — FR-12.5).`
        : `Document Draft Ready (FR-12.1): Case records for **${activeCase.crimeNumber}** are mapped for **${label}**. Use the quick-open button below to review, verify mandatory fields, and export the watermarked DRAFT document (.DOC / Print-PDF / Plain Text). Per FR-12.5, no emails are sent automatically.`,
    };
  }

  // 3. On-demand Legal Guidance ONLY when explicitly asked (FR-10.1 & FR-10.2)
  if (
    q.includes("legal") ||
    q.includes("section") ||
    q.includes("bns") ||
    q.includes("bnss") ||
    q.includes("it act") ||
    q.includes("ipc") ||
    q.includes("சட்ட") ||
    q.includes("பிரிவு")
  ) {
    const provisions = deriveLegalProvisions(activeCase);
    provisions.forEach((p) => p.citations.forEach(pushCit));
    const lines = provisions.map(
      (p) =>
        `• **${p.act} — ${p.section}** (${p.title}): ${p.supportingFacts}${p.citations[0] ? ` [File: ${p.citations[0].fileName}, Row ${p.citations[0].rowNumber}]` : ""}`
    );
    return {
      language: lang,
      citations,
      isLegalAdvisory: true,
      triggerLegalPanel: true,
      content: isTamil
        ? `⚖️ **சட்ட ஆலோசனை (FR-10.1/10.2 — சட்டப் பிரிவு சரிபார்ப்பிற்கு உட்பட்டது):**\n\n${lines.join("\n")}\n\n*குறிப்பு: இது விசாரணை அதிகாரியின் கோரிக்கையின் பேரில் மட்டுமே வழங்கப்படும் ஆலோசனை; இறுதி சட்டப் பிரிவுகளை Legal Cell உறுதிப்படுத்த வேண்டும்.*`
        : `⚖️ **Advisory Legal Provisions (FR-10.1/10.2 — Subject to Legal Cell Verification):**\n\n${lines.join("\n")}\n\n*Disclaimer: Provided strictly on officer request. These sections are advisory indicators tied to case facts and must be verified by the Legal Cell / Public Prosecutor before inclusion in the FIR or chargesheet.*`,
    };
  }

  // 4. "What next?" Investigation Guidance (FR-9.1 & FR-9.2)
  if (
    q.includes("what next") ||
    q.includes("next step") ||
    q.includes("recommend") ||
    q.includes("guidance") ||
    q.includes("அடுத்து") ||
    q.includes("நடவடிக்கை")
  ) {
    const steps = deriveInvestigativeSteps(activeCase, crossLinks);
    steps.forEach((s) => pushCit(s.citation));
    const bullets = steps.map(
      (s, i) =>
        `${i + 1}. **[${s.priority}] ${isTamil ? s.titleTa : s.title}**\n   • Finding: ${s.finding} [File: ${s.citation.fileName}, Row ${s.citation.rowNumber}]`
    );
    return {
      language: lang,
      citations,
      content: isTamil
        ? `🧭 **அடுத்த கட்ட விசாரணை பரிந்துரைகள் (FR-9.1 / FR-9.2 — ${activeCase.crimeNumber}):**\n\n${bullets.join("\n\n")}\n\n*விசாரணை அதிகாரி CoWork பலகையில் ஒவ்வொரு நடவடிக்கைக்கும் ஒப்புதல் (Approve) வழங்கலாம்.*`
        : `🧭 **Suggested Investigative Next Steps (FR-9.1 / FR-9.2 — ${activeCase.crimeNumber}):**\n\n${bullets.join("\n\n")}\n\n*Review and approve individual actions in the Agentic CoWork panel.*`,
    };
  }

  // 5. Cross-Case Intelligence (FR-2.4)
  if (
    q.includes("cross-case") ||
    q.includes("cross case") ||
    q.includes("other case") ||
    q.includes("common") ||
    q.includes("link") ||
    q.includes("பிற வழக்கு") ||
    q.includes("தொடர்பு")
  ) {
    if (crossLinks.length === 0) {
      return {
        language: lang,
        citations: [],
        content: isTamil
          ? `${activeCase.crimeNumber} வழக்கிற்கும் மற்ற வழக்குகளுக்கும் இடையே பொதுவான எண்கள் அல்லது வங்கி கணக்குகள் எதுவும் கண்டறியப்படவில்லை.`
          : `No shared phone numbers, IMEIs, bank accounts, UPI handles, or IPs were detected between ${activeCase.crimeNumber} and your other cases.`,
      };
    }
    const items = crossLinks.map((m) => {
      const occs = m.occurrences.map((o) => {
        pushCit({
          id: `cit-xc-${o.caseId}-${o.fileName}-${o.rowNumber}`,
          caseId: o.caseId,
          crimeNumber: o.crimeNumber,
          fileName: o.fileName,
          rowNumber: o.rowNumber,
          recordType: m.entityType === "BANK_ACCOUNT" || m.entityType === "UPI_ID" ? "BANK" : m.entityType === "IP_ADDRESS" ? "IPDR" : "CDR",
          excerpt: o.context,
          fileSha256: "cross-case-verified",
          isCrossCase: o.caseId !== activeCase.id,
        });
        return `${o.crimeNumber} ([File: ${o.fileName}, Row ${o.rowNumber}])`;
      });
      return `• **${m.entityType}: ${m.entityValue}** — Found across ${occs.join(" ↔ ")}`;
    });
    return {
      language: lang,
      citations,
      content: isTamil
        ? `🔗 **பிற வழக்குகளுடனான பொதுவான தரவு இணைப்புகள் (FR-2.4):**\n\n${items.join("\n")}\n\n*குறிப்பு: உரையாடல் நினைவகம் ஒவ்வொரு வழக்கிற்கும் தனித்தனியாகப் பாதுகாக்கப்படுகிறது (FR-11.3); பொதுவான தரவுகள் மட்டுமே ஆதாரங்களுடன் காட்டப்படுகின்றன.*`
        : `🔗 **Cross-Case Shared Entity Matches (FR-2.4):**\n\n${items.join("\n")}\n\n*Note: Chat memory remains strictly isolated per case (FR-11.3); only verified entity overlaps are surfaced with source citations.*`,
    };
  }

  // 6. Night-time calls & rapid debit correlation (FR-8.3, FR-8.4, FR-8.5)
  if (
    q.includes("night") ||
    q.includes("correlat") ||
    q.includes("rapid") ||
    q.includes("pattern") ||
    q.includes("இரவு") ||
    q.includes("ஒப்பீடு")
  ) {
    const nightCalls = activeCase.parsed.cdr.filter((r) => {
      const hr = Number(r.dateTime.slice(11, 13));
      return hr >= 0 && hr <= 5;
    });
    nightCalls.forEach((r) =>
      pushCit({
        id: `cit-night-${r.rowNumber}`,
        caseId: activeCase.id,
        crimeNumber: activeCase.crimeNumber,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        recordType: "CDR",
        excerpt: `${r.callingNumber} → ${r.calledNumber} (${r.durationSec}s) @ ${r.dateTime}`,
        fileSha256: getFileHash(activeCase, r.fileName),
      })
    );
    const rapid = fin.indicators.filter((i) => i.kind === "RAPID_CREDIT_DEBIT");
    rapid.forEach((r) => r.citations.forEach(pushCit));

    const nightLines =
      nightCalls.length > 0
        ? nightCalls.map(
            (r) =>
              `• ${r.dateTime}: ${r.callingNumber} → ${r.calledNumber} (${r.durationSec}s, ${r.towerLocation}) [File: ${r.fileName}, Row ${r.rowNumber}]`
          )
        : ["• No night-time calls (00:00–05:00 IST) found in parsed CDRs."];

    const rapidLines =
      rapid.length > 0
        ? rapid.map(
            (r) =>
              `• ${r.label}: ${r.detail} [File: ${r.citations[0].fileName}, Row ${r.citations[0].rowNumber}] → [File: ${r.citations[1].fileName}, Row ${r.citations[1].rowNumber}]`
          )
        : ["• No rapid credit-then-debit pairs detected within 20 minutes."];

    return {
      language: lang,
      citations,
      content: isTamil
        ? `⏱️ **இரவு நேர அழைப்புகள் மற்றும் விரைவான வங்கி பரிமாற்ற ஒப்பீடு (FR-8.3 – FR-8.6):**\n\n**இரவு நேர அழைப்புகள் (00:00–05:00 IST):**\n${nightLines.join("\n")}\n\n**விரைவான பணப் பரிமாற்றம் (Rapid Layering):**\n${rapidLines.join("\n")}\n\n*முக்கிய குறிப்பு (FR-8.6): இவை விசாரணை அதிகாரி சரிபார்க்க வேண்டிய குறியீடுகள் (Indicators) மட்டுமே; குற்றத் தீர்மானம் அல்ல.*`
        : `⏱️ **Night-Time Activity & Rapid Financial Correlation (FR-8.3 – FR-8.6):**\n\n**Night-Time Calls (00:00–05:00 IST):**\n${nightLines.join("\n")}\n\n**Rapid Credit-to-Debit Sequences:**\n${rapidLines.join("\n")}\n\n**Call–Transaction Proximity:** ${timeline.correlatedPairs} bank transaction(s) occurred within ±15 minutes of a logged CDR event.\n\n*Mandatory Notice (FR-8.6): All detected patterns are investigative indicators for IO verification, not conclusions of guilt.*`,
    };
  }

  // 7. OCR check (FR-6.5)
  if (q.includes("ocr") || q.includes("scan") || q.includes("kyc form")) {
    const ocrFile = activeCase.files.find((f) => f.detectedType === "SCANNED_PDF");
    if (!ocrFile) {
      return {
        language: lang,
        citations: [],
        content: `No scanned PDF files requiring OCR are present in ${activeCase.crimeNumber}.`,
      };
    }
    if (ocrFile.status !== "OCR_COMPLETE") {
      return {
        language: lang,
        citations: [],
        content: `File **${ocrFile.fileName}** is currently marked **NEEDS_OCR** (FR-6.1). Open Evidence Intake and click "Run Local OCR" to extract text with page confidence scoring before querying it.`,
      };
    }
    pushCit({
      id: `cit-ocr-${ocrFile.id}`,
      caseId: activeCase.id,
      crimeNumber: activeCase.crimeNumber,
      fileName: ocrFile.fileName,
      rowNumber: 1,
      recordType: "SCANNED_PDF",
      excerpt: ocrFile.ocrExtractedText || ocrFile.rawContent,
      fileSha256: ocrFile.sha256,
      isOcr: true,
      ocrConfidence: ocrFile.ocrConfidence,
    });
    return {
      language: lang,
      citations,
      content: `📄 **Processed Extract (OCR) — Confidence: ${ocrFile.ocrConfidence}% (FR-6.5):**\n\n${ocrFile.ocrExtractedText} [File: ${ocrFile.fileName}, Row 1]\n\n*Source notice: Extracted via local OCR engine. Verify flagged fields against the unaltered original scan.*`,
    };
  }

  // 7b. Financial trail / ATM / pending bank / missing items
  const wantsMoneyTrail =
    q.includes("where did the money") ||
    q.includes("money go") ||
    q.includes("money trail") ||
    q.includes("layer") ||
    q.includes("பணம் எங்கே") ||
    q.includes("பணப் பாதை");
  const wantsAtm =
    q.includes("atm") ||
    q.includes("cash withdrawal") ||
    q.includes("withdraw") ||
    q.includes("ஏடிஎம்") ||
    q.includes("பணம் எடுத்த");
  const wantsPendingBank =
    q.includes("pending bank") ||
    q.includes("bank response") ||
    q.includes("pending response") ||
    q.includes("வங்கி பதில்") ||
    q.includes("நிலுவை");
  const wantsMissing =
    q.includes("what is missing") ||
    q.includes("what's missing") ||
    q.includes("unresolved") ||
    q.includes("gap") ||
    q.includes("விடுபட்ட") ||
    q.includes("என்ன குறை");

  if (wantsMoneyTrail || wantsAtm || wantsPendingBank || wantsMissing) {
    const model = buildFinancialWorkbench(activeCase, requests);
    model.transactions.slice(0, 8).forEach((t) => pushCit(t.citation));

    if (wantsAtm && !wantsMoneyTrail) {
      const withdrawals = model.transactions.filter((t) => t.kind === "WITHDRAWAL");
      withdrawals.forEach((t) => pushCit(t.citation));
      if (withdrawals.length === 0) {
        return {
          language: lang,
          citations: [],
          content: isTamil
            ? `${activeCase.crimeNumber} வழக்கில் ATM / பணம் எடுத்தல் பதிவுகள் இல்லை.`
            : `No ATM or cash-withdrawal rows are present in the parsed money trail for ${activeCase.crimeNumber}.`,
        };
      }
      const lines = withdrawals.map(
        (t) =>
          `• ${t.dateTime}: ${t.sourceAccount} withdrew ${formatInr(t.amount)} via ${t.mode} at ${t.beneficiaryAccount} [File: ${t.citation.fileName}, Sheet: ${t.citation.sheetName || "n/a"}, Row ${t.citation.rowNumber}]`
      );
      return {
        language: lang,
        citations,
        content: isTamil
          ? `🏧 **ATM / பணம் எடுத்த கணக்குகள் — ${activeCase.crimeNumber}:**\n\n${lines.join("\n")}\n\nமொத்த ATM/Cash: **${formatInr(model.kpis.totalAtmCashWithdrawals)}**.`
          : `🏧 **Accounts with ATM / cash withdrawals — ${activeCase.crimeNumber}:**\n\n${lines.join("\n")}\n\nTotal ATM/Cash withdrawals: **${formatInr(model.kpis.totalAtmCashWithdrawals)}**. These amounts are counted once and kept distinct from onward account-to-account transfers.`,
      };
    }

    if (wantsPendingBank && !wantsMoneyTrail) {
      const pending = model.accounts.filter((a) => a.pendingResponse && !a.isCashTerminal);
      pending.forEach((a) => a.citations.slice(0, 1).forEach(pushCit));
      if (pending.length === 0) {
        return {
          language: lang,
          citations,
          content: `No beneficiary accounts are currently marked pending bank response in ${activeCase.crimeNumber}.`,
        };
      }
      const lines = pending.map((a) => {
        const cit = a.citations[0];
        return `• **${a.accountNumber}** (${a.accountHolder || "holder unknown"}, ${a.bankName || "bank unknown"}) — ${holdBadgeLabel(a.holdStatus)}. ${a.bankResponse || "No response text."}${cit ? ` [File: ${cit.fileName}, Sheet: ${cit.sheetName || "n/a"}, Row ${cit.rowNumber}]` : ""}`;
      });
      return {
        language: lang,
        citations,
        content: isTamil
          ? `🏦 **வங்கி பதில் நிலுவையில் உள்ள கணக்குகள் — ${activeCase.crimeNumber}:**\n\n${lines.join("\n")}`
          : `🏦 **Accounts pending bank response — ${activeCase.crimeNumber}:**\n\n${lines.join("\n")}\n\nHold / freeze actions remain DRAFT for officer review and are never auto-executed.`,
      };
    }

    if (wantsMissing && !wantsMoneyTrail) {
      model.missingItems.forEach((_, i) => {
        const cit = model.transactions[i]?.citation;
        if (cit) pushCit(cit);
      });
      return {
        language: lang,
        citations,
        content: isTamil
          ? `❓ **விடுபட்ட / நிலுவை விசாரணை அம்சங்கள் — ${activeCase.crimeNumber}:**\n\n${model.missingItems.map((m) => `• ${m}`).join("\n")}\n\nதீர்வு காணப்படாத இடைவெளி: **${formatInr(model.kpis.unresolvedGap)}** (அறிவிக்கப்பட்ட இழப்பு − நிறுத்தி வைக்கப்பட்ட தொகை).`
          : `❓ **What is missing — ${activeCase.crimeNumber}:**\n\n${model.missingItems.map((m) => `• ${m}`).join("\n")}\n\nUnresolved gap: **${formatInr(model.kpis.unresolvedGap)}** (reported loss minus amount held/frozen). Report readiness: **${model.kpis.reportReadiness}** — ${model.kpis.reportReadinessLabel}.`,
      };
    }

    const layerLines = model.layers.map((bucket) => {
      const accLines = bucket.accounts
        .map((a) => {
          const cit = a.citations[0];
          return `  - ${a.accountNumber} (${a.accountHolder || "—"}) · received ${formatInr(a.amountReceived)} · onward ${formatInr(a.amountTransferredOnward)} · withdrawn ${formatInr(a.amountWithdrawn)} · held ${formatInr(a.amountHeld)} · ${holdBadgeLabel(a.holdStatus)}${cit ? ` [File: ${cit.fileName}, Sheet: ${cit.sheetName || "n/a"}, Row ${cit.rowNumber}]` : ""}`;
        })
        .join("\n");
      return `**${bucket.label}**\n${accLines}`;
    });
    return {
      language: lang,
      citations,
      content: isTamil
        ? `💸 **அடுக்கு வாரியான பணப் பாதை — ${activeCase.crimeNumber}:**\n\nகண்டறியப்பட்ட வரவு: ${formatInr(model.kpis.totalTracedInflow)} · முதல் அடுக்கு மேல்நோக்கி பரிமாற்றம்: ${formatInr(model.kpis.totalOnwardTransfers)} · ATM/Cash: ${formatInr(model.kpis.totalAtmCashWithdrawals)} · நிறுத்தம்: ${formatInr(model.kpis.amountHeldFrozen)}\n\n${layerLines.join("\n\n")}\n\n*ஒரே பணம் பல அடுக்குகளில் இரட்டிப்பாகக் கணக்கிடப்படவில்லை.*`
        : `💸 **Where the money went — ${activeCase.crimeNumber}:**\n\nTraced inflow ${formatInr(model.kpis.totalTracedInflow)} · Layer-1 onward transfers ${formatInr(model.kpis.totalOnwardTransfers)} · ATM/Cash ${formatInr(model.kpis.totalAtmCashWithdrawals)} · Held/Frozen ${formatInr(model.kpis.amountHeldFrozen)} · Unresolved gap ${formatInr(model.kpis.unresolvedGap)}.\n\n${layerLines.join("\n\n")}\n\n*Onward-transfer totals count the first dispersion hop once so the same rupees are not added again at every later layer.*`,
    };
  }

  const wantsCrypto =
    q.includes("crypto") ||
    q.includes("usdt") ||
    q.includes("wallet") ||
    q.includes("trc-20") ||
    q.includes("trc20") ||
    q.includes("erc-20") ||
    q.includes("exchange") ||
    q.includes("கிரிப்டோ") ||
    q.includes("யுஎஸ்டிடி");
  if (wantsCrypto) {
    const crypto = buildCryptoWorkbench(activeCase);
    if (crypto.rows.length === 0) {
      return {
        language: lang,
        citations: [],
        content: isTamil
          ? `${activeCase.crimeNumber} வழக்கில் கிரிப்டோ ஆதாரம் பதிவேற்றப்படவில்லை. Not Available / Pending.`
          : `No crypto evidence uploaded yet for ${activeCase.crimeNumber}. Not Available / Pending.`,
      };
    }
    crypto.rows.forEach((r) =>
      pushCit({
        id: `cit-crypto-${r.fileId}-${r.rowNumber}`,
        caseId: activeCase.id,
        crimeNumber: activeCase.crimeNumber,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        recordType: "CRYPTO",
        sheetName: r.sheetName,
        excerpt: `${r.txHash} ${r.amount} ${r.token}`,
        fileSha256: getFileHash(activeCase, r.fileName),
      })
    );
    const lines = crypto.rows.map(
      (r) =>
        `• ${r.timestamp}: ${r.fromWallet} → ${r.toWallet} · ${r.amount} ${r.token} · fee ${r.networkFee} ${r.feeToken || ""} · ${networkLabel(r.network)} · ${r.exchange || "Unattributed"} · hash ${r.txHash} [File: ${r.fileName}, Sheet: ${r.sheetName}, Row ${r.rowNumber}]`
    );
    return {
      language: lang,
      citations,
      content: isTamil
        ? `🪙 **கிரிப்டோ / USDT பாதை — ${activeCase.crimeNumber}:**\n\n${lines.join("\n")}\n\nமொத்த USDT: ${crypto.kpis.totalUsdt}. INR: ${crypto.kpis.totalInr ?? "Not Available / Pending"}. பரிமாற்றகங்கள்: ${crypto.kpis.exchanges.join(", ") || "Unattributed"}.`
        : `🪙 **Crypto / USDT trail — ${activeCase.crimeNumber}:**\n\n${lines.join("\n")}\n\nTotal USDT traced: ${crypto.kpis.totalUsdt}. INR equivalent: ${crypto.kpis.totalInr ?? "Not Available / Pending"}. Attributed exchanges: ${crypto.kpis.exchanges.join(", ") || "Unattributed"}. Fees total: ${crypto.kpis.totalFees}.`,
    };
  }

  // 8. Follow-up number lookup (FR-7.5 & FR-8.1)
  const phoneMatch = query.match(/\+?91[\s-]?\d{5}[\s-]?\d{5}|\d{10}/);
  let targetNumber = phoneMatch ? phoneMatch[0].replace(/\s+/g, " ").trim() : "";
  if (
    !targetNumber &&
    (q.includes("same number") || q.includes("that number") || q.includes("அந்த எண்"))
  ) {
    const lastAssistant = [...previousMessages].reverse().find((m) => m.role === "assistant");
    const prevPhone = lastAssistant?.content.match(/\+91 \d{5} \d{5}/);
    if (prevPhone) targetNumber = prevPhone[0];
  }
  if (targetNumber) {
    const digits = targetNumber.replace(/\D/g, "").slice(-10);
    const matchedCdr = activeCase.parsed.cdr.filter(
      (r) =>
        r.callingNumber.replace(/\D/g, "").endsWith(digits) ||
        r.calledNumber.replace(/\D/g, "").endsWith(digits)
    );
    const matchedCaf = activeCase.parsed.caf.find((r) =>
      r.mobileNumber.replace(/\D/g, "").endsWith(digits)
    );
    const matchedIpdr = activeCase.parsed.ipdr.filter((r) =>
      r.subscriberNumber.replace(/\D/g, "").endsWith(digits)
    );

    if (matchedCdr.length === 0 && !matchedCaf && matchedIpdr.length === 0) {
      return {
        language: lang,
        citations: [],
        content: `No records found for **${targetNumber}** in ${activeCase.crimeNumber} (FR-7.4).`,
      };
    }

    if (matchedCaf) {
      pushCit({
        id: `cit-caf-${matchedCaf.rowNumber}`,
        caseId: activeCase.id,
        crimeNumber: activeCase.crimeNumber,
        fileName: matchedCaf.fileName,
        rowNumber: matchedCaf.rowNumber,
        recordType: "CAF",
        excerpt: `${matchedCaf.subscriberName} (${matchedCaf.operator}) — ${matchedCaf.address}`,
        fileSha256: getFileHash(activeCase, matchedCaf.fileName),
      });
    }
    matchedCdr.slice(0, 3).forEach((r) =>
      pushCit({
        id: `cit-cdr-${r.rowNumber}`,
        caseId: activeCase.id,
        crimeNumber: activeCase.crimeNumber,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        recordType: "CDR",
        excerpt: `${r.callingNumber} → ${r.calledNumber} (${r.durationSec}s) @ ${r.dateTime}`,
        fileSha256: getFileHash(activeCase, r.fileName),
      })
    );
    matchedIpdr.slice(0, 2).forEach((r) =>
      pushCit({
        id: `cit-ipdr-${r.rowNumber}`,
        caseId: activeCase.id,
        crimeNumber: activeCase.crimeNumber,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        recordType: "IPDR",
        excerpt: `${r.subscriberNumber} → ${r.destIp}:${r.destPort} (${r.dataVolumeKb} KB)`,
        fileSha256: getFileHash(activeCase, r.fileName),
      })
    );

    return {
      language: lang,
      citations,
      content: `📱 **Subscriber & Activity Profile (FR-8.1) — ${matchedCaf?.mobileNumber || targetNumber}:**\n\n• **CAF Subscriber:** ${matchedCaf ? `${matchedCaf.subscriberName} (${matchedCaf.fatherOrSpouseName}), ${matchedCaf.address} · Operator: ${matchedCaf.operator} [File: ${matchedCaf.fileName}, Row ${matchedCaf.rowNumber}]` : "Not available in current case folder (recommend Section 94 BNSS CAF requisition)."}\n• **CDR Activity:** ${matchedCdr.length} call record(s), total duration ${matchedCdr.reduce((s, x) => s + x.durationSec, 0)}s.${matchedCdr[0] ? ` [File: ${matchedCdr[0].fileName}, Row ${matchedCdr[0].rowNumber}]` : ""}\n• **IPDR Sessions:** ${matchedIpdr.length} session(s) logged${matchedIpdr[0] ? ` connecting to ${matchedIpdr[0].destIp}:${matchedIpdr[0].destPort} [File: ${matchedIpdr[0].fileName}, Row ${matchedIpdr[0].rowNumber}]` : ""}.`,
    };
  }

  // 9. Default / Comprehensive Summary: Top suspects, numbers, and mule bank transfers (EN & TA)
  const topContacts = rankings.slice(0, 3);
  topContacts.forEach((c) => pushCit(c.sampleCitation));
  const topCounterparties = fin.counterparties.slice(0, 3);
  topCounterparties.forEach((cp) => pushCit(cp.citation));

  const contactLines = topContacts.map(
    (c, idx) =>
      `${idx + 1}. **${c.number}** (${c.subscriberName}) — ${c.callCount} calls, ${c.totalDurationSec}s total${c.nightCalls > 0 ? `, ${c.nightCalls} night calls` : ""}${c.callForwardCount > 0 ? `, ${c.callForwardCount} CALL_FWD` : ""} [File: ${c.sampleCitation.fileName}, Row ${c.sampleCitation.rowNumber}]`
  );

  const bankLines = topCounterparties.map(
    (cp, idx) =>
      `${idx + 1}. **${cp.counterparty}** — Outflow ${formatInr(cp.totalOutflow)} across ${cp.txCount} tx (${cp.modes.join("/")}) [File: ${cp.citation.fileName}, Row ${cp.citation.rowNumber}]`
  );

  const xcNote =
    crossLinks.length > 0
      ? isTamil
        ? `\n\n🔗 **பிற வழக்கு எச்சரிக்கை (FR-2.4):** இந்த வழக்கில் ${crossLinks.length} பொதுவான தரவுகள் (${crossLinks.map((m) => m.entityValue).slice(0, 3).join(", ")}) பிற வழக்குகளுடன் பொருந்துகின்றன.`
        : `\n\n🔗 **Cross-Case Alert (FR-2.4):** ${crossLinks.length} shared entity match(es) detected with other cases (${crossLinks.map((m) => m.entityValue).slice(0, 3).join(", ")}).`
      : "";

  return {
    language: lang,
    citations,
    content: isTamil
      ? `📊 **வழக்கு ஆதார சுருக்கம் — ${activeCase.crimeNumber} (${activeCase.titleTa}):**\n\n**1. முக்கிய தொலைபேசி எண்கள் மற்றும் சந்தேக நபர்கள் (CDR & CAF):**\n${contactLines.join("\n")}\n\n**2. மியூல் வங்கிப் பணப் பரிமாற்றங்கள் (மொத்த வரவு: ${formatInr(fin.totalCredit)} | மொத்த செலவு: ${formatInr(fin.totalDebit)}):**\n${bankLines.join("\n")}${xcNote}\n\n*குறிப்பு (FR-8.6): மேலே உள்ள அனைத்து புள்ளிவிவரங்களும் வழக்கின் கோப்புகளிலிருந்து கணக்கிடப்பட்ட விசாரணை குறியீடுகள் ஆகும்.*`
      : `📊 **Grounded Evidence Summary — ${activeCase.crimeNumber} (${activeCase.title}):**\n\n**1. Top Contacted Numbers & Subscribers (CDR + CAF):**\n${contactLines.join("\n")}\n\n**2. Mule Account Outflow & Layering (Total Credit: ${formatInr(fin.totalCredit)} | Total Debit: ${formatInr(fin.totalDebit)}):**\n${bankLines.join("\n")}${xcNote}\n\n*Note (FR-8.6): All figures are deterministically computed from parsed evidence rows as investigative indicators for IO verification.*`,
  };
}
