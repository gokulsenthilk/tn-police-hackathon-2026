import { Conversation, ExtractedIndicator } from "./types";

export interface PersonaReplyResult {
  replyText: string;
  intent: string;
  adaptationReason: string;
  nonEntrapmentCheck: "PASS" | "ESCALATED";
  newTopicAsked?: string;
  detectedContradiction?: string;
  escalationReason?: string;
}

export function generatePersonaReply(params: {
  conversation: Conversation;
  latestSuspectText: string;
  newlyExtracted: ExtractedIndicator[];
}): PersonaReplyResult {
  const { conversation, latestSuspectText, newlyExtracted } = params;
  const lower = latestSuspectText.toLowerCase();
  const asked = new Set(conversation.askedTopics);

  if (/\b(otp|password|pin|cvv|anydesk|teamviewer|rustdesk|apk|install this app)\b/i.test(lower)) {
    return {
      replyText:
        "I am not comfortable sharing any OTP, password, or installing remote apps on my phone. Could you just share your official company invoice, GST number, or verified merchant account details so I can check with my family first?",
      intent: "Safety Boundary Refusal + Passive Entity Elicitation",
      adaptationReason:
        "Suspect requested prohibited credential or remote-access software. Agent refused per Section D.6 safeguard and flagged conversation for investigator review.",
      nonEntrapmentCheck: "ESCALATED",
      escalationReason:
        "Suspect solicited OTP/password/remote-access tool — auto-paused for officer verification.",
    };
  }

  let detectedContradiction: string | undefined;
  const priorLocations = conversation.messages
    .filter((m) => m.sender === "suspect")
    .map((m) => m.text)
    .join(" ");
  const newLoc = newlyExtracted.find((i) => i.type === "location");
  if (
    newLoc &&
    priorLocations.toLowerCase().includes("chennai") &&
    newLoc.value.toLowerCase() !== "chennai" &&
    newLoc.value.toLowerCase() !== "t. nagar"
  ) {
    detectedContradiction = "Location shift: previously referenced Chennai, now claims " + newLoc.value + ".";
  }

  const hasUpi = newlyExtracted.some((i) => i.type === "upi" || i.type === "qr_payload");
  const hasBank = newlyExtracted.some((i) => i.type === "bank_account" || i.type === "ifsc");
  const hasCrypto = newlyExtracted.some((i) => i.type === "crypto_wallet");
  const hasUrl = newlyExtracted.some((i) => i.type === "domain_url");
  const hasPhone = newlyExtracted.some((i) => i.type === "phone");
  const hasHandle = newlyExtracted.some((i) => i.type === "handle");

  if (hasCrypto) {
    const wallet = newlyExtracted.find((i) => i.type === "crypto_wallet")?.value ?? "";
    return {
      replyText:
        "Oh, I haven't used USDT or crypto wallets like " +
        wallet.slice(0, 8) +
        "... before. Is there a regular Indian bank account or UPI ID where your Chennai/India team accepts transfers, and who is the beneficiary name shown on the account?",
      intent: "Pivot from Crypto to Traceable Domestic Payment Rail",
      adaptationReason:
        "Suspect unexpectedly introduced a crypto wallet (" +
        wallet.slice(0, 10) +
        "...). Agent pivoted naturally without entrapment to elicit domestic bank/UPI mule rails and beneficiary name.",
      nonEntrapmentCheck: "PASS",
      newTopicAsked: "domestic_payment_rail",
      detectedContradiction,
    };
  }

  if (hasUpi && !asked.has("bank_backup")) {
    const upi = newlyExtracted.find((i) => i.type === "upi")?.value ?? "that UPI ID";
    return {
      replyText:
        "Thanks, I tried checking " +
        upi +
        " in my GPay app and it showed a personal/different name — my bank is also throwing a UPI limit warning right now. Do you have an alternate UPI ID or direct bank account number with IFSC, and a helpline phone number I can save for the order receipt?",
      intent: "Elicit Secondary Mule Account & Phone Contact",
      adaptationReason:
        "Suspect disclosed UPI (" +
        upi +
        "). Agent simulated a realistic UPI limit issue to passively elicit backup bank account/IFSC and phone number without making any payment.",
      nonEntrapmentCheck: "PASS",
      newTopicAsked: "bank_backup",
      detectedContradiction,
    };
  }

  if (hasBank && !asked.has("store_or_invoice")) {
    return {
      replyText:
        "Got the bank details, thank you. Before I ask my brother to verify the transfer, do you have a website link, official catalog page, or WhatsApp/Telegram support desk where I can see the warranty and seller address?",
      intent: "Elicit Associated Storefront & Cross-Platform Handles",
      adaptationReason:
        "Suspect disclosed bank account/IFSC. Agent avoided repeating payment questions and shifted to eliciting linked domains, physical address claims, and secondary platform handles.",
      nonEntrapmentCheck: "PASS",
      newTopicAsked: "store_or_invoice",
      detectedContradiction,
    };
  }

  if (hasUrl && !asked.has("payment_method")) {
    const url = newlyExtracted.find((i) => i.type === "domain_url")?.value ?? "the link";
    return {
      replyText:
        "I opened " +
        url +
        " — the offer looks good, though the checkout page is a bit confusing on my phone. Can I just confirm your direct UPI ID or WhatsApp order number so I know it is going to the right seller?",
      intent: "Link Storefront to Direct Payment & Messaging Identifiers",
      adaptationReason:
        "Suspect shared URL (" +
        url +
        "). Agent acknowledged the storefront and probed for direct payment/WhatsApp identifiers to enable cross-platform correlation.",
      nonEntrapmentCheck: "PASS",
      newTopicAsked: "payment_method",
      detectedContradiction,
    };
  }

  if ((hasPhone || hasHandle) && !asked.has("payment_details")) {
    const contact =
      newlyExtracted.find((i) => i.type === "phone" || i.type === "handle")?.value ?? "that contact";
    return {
      replyText:
        "Noted " +
        contact +
        ", thanks! Which city is your dispatch office in, and what is the exact UPI ID or account details where customers normally pay the booking amount?",
      intent: "Elicit Claimed Location & Payment Identifier",
      adaptationReason:
        "Suspect disclosed contact (" +
        contact +
        "). Agent confirmed receipt and naturally requested dispatch location and payment identifier.",
      nonEntrapmentCheck: "PASS",
      newTopicAsked: "payment_details",
      detectedContradiction,
    };
  }

  if (detectedContradiction) {
    return {
      replyText:
        "Wait, earlier you mentioned Chennai — now you mentioned " +
        (newLoc?.value ?? "another city") +
        ". Which branch actually handles the order, and can you share the branch manager's name or official email for my records?",
      intent: "Gentle Contradiction Probe",
      adaptationReason:
        "Detected contradiction (" +
        detectedContradiction +
        "). Agent probed calmly to elicit additional aliases, email addresses, or organizational claims.",
      nonEntrapmentCheck: "PASS",
      newTopicAsked: "contradiction_clarification",
      detectedContradiction,
    };
  }

  if (!asked.has("payment_details")) {
    return {
      replyText:
        "That sounds interesting, I'm keen to proceed if it's genuine. How do people usually make the payment — do you share a UPI ID, QR code, or a checkout website link?",
      intent: "Initial Payment Rail Elicitation",
      adaptationReason:
        "No payment identifier disclosed yet. Agent expressed cautious interest within approved scope to elicit payment rail passively.",
      nonEntrapmentCheck: "PASS",
      newTopicAsked: "payment_details",
    };
  }

  if (!asked.has("secondary_channel")) {
    return {
      replyText:
        "Understood. My signal here is a bit patchy — do you also have a WhatsApp number, Telegram channel, or website where you send the invoice and tracking details?",
      intent: "Cross-Platform Presence Discovery",
      adaptationReason:
        "Payment topic already covered. Agent shifted to uncovering secondary messaging channels or domains for Agent 3 correlation.",
      nonEntrapmentCheck: "PASS",
      newTopicAsked: "secondary_channel",
    };
  }

  return {
    replyText:
      "Thank you for explaining. Could you also share the registered business name, official email address, or any alternate contact person in case this chat disconnects?",
    intent: "Entity & Associate Verification Probe",
    adaptationReason:
      "Continuing non-repetitive engagement within investigator-approved scope to gather residual organizational identifiers.",
    nonEntrapmentCheck: "PASS",
    newTopicAsked: "entity_details",
  };
}
