import { fixtureFor } from "./inspect";
import type { PaymentIntel, ScoringConfig } from "./types";

export function analysePayment(domain: string, scoring: ScoringConfig): PaymentIntel {
  const fixture = fixtureFor(domain);
  const pay = fixture.payment;
  const evaluations: Record<string, { triggered: boolean; explanation: string }> = {
    p01: {
      triggered: pay.anonymous,
      explanation: pay.anonymous
        ? "Beneficiary identity is concealed or only a personal alias is shown."
        : "No anonymous transfer mechanism observed.",
    },
    p02: {
      triggered: pay.personalAccount,
      explanation: pay.personalAccount
        ? "Payment instructions point to a personal UPI ID or individual account."
        : "No personal-account instruction observed.",
    },
    p03: {
      triggered: pay.unrelatedBeneficiary,
      explanation: pay.unrelatedBeneficiary
        ? "Payee name does not match the claimed business or institution."
        : "Beneficiary appears consistent or was not displayed.",
    },
    p04: {
      triggered: pay.upiIds.some((id) => !id.includes(domain.split(".")[0].slice(0, 4))),
      explanation:
        pay.upiIds.length > 0
          ? `UPI ID(s) ${pay.upiIds.join(", ")} do not match claimed brand ${fixture.claimedBrand}.`
          : "No UPI ID observed.",
    },
    p05: {
      triggered: pay.upiIds.length > 1,
      explanation:
        pay.upiIds.length > 1
          ? `Multiple unrelated UPI IDs present: ${pay.upiIds.join(", ")}.`
          : "Fewer than two UPI IDs observed.",
    },
    p06: {
      triggered: Boolean(pay.paymentLinkDomain && pay.paymentLinkDomain !== domain),
      explanation: pay.paymentLinkDomain
        ? `Payment link redirects to ${pay.paymentLinkDomain}.`
        : "No off-domain payment link observed.",
    },
    p07: {
      triggered: pay.suspiciousGateway || pay.gateway === "Not Identified" && pay.modes.length > 0,
      explanation:
        pay.modes.length > 0 && pay.gateway === "Not Identified"
          ? "Payment is collected without a recognised gateway."
          : "Gateway identification is acceptable or no payment page was observed.",
    },
    p08: {
      triggered: pay.illegalGateway !== "No",
      explanation:
        pay.illegalGateway === "No"
          ? "No unauthorised gateway integration indicated."
          : "Gateway authorisation requires verification or appears illegal.",
    },
    p09: {
      triggered: Boolean(pay.gatewayDomain && pay.gatewayDomain !== domain),
      explanation: pay.gatewayDomain
        ? `Gateway/checkout domain ${pay.gatewayDomain} differs from ${domain}.`
        : "No gateway domain mismatch observed.",
    },
    p10: {
      triggered: Boolean(pay.checkoutDomain && pay.checkoutDomain !== domain),
      explanation: pay.checkoutDomain
        ? `Payment page hosted on ${pay.checkoutDomain}.`
        : "Checkout remained on the advertised domain or was not observed.",
    },
    p11: {
      triggered: pay.cryptoOnly,
      explanation: pay.cryptoOnly
        ? "Only cryptocurrency / VDA payment is offered."
        : "Payment is not crypto-only.",
    },
    p12: {
      triggered: pay.giftCard,
      explanation: pay.giftCard
        ? "Victim is asked to pay with gift cards or vouchers."
        : "No gift-card request observed.",
    },
    p13: {
      triggered: pay.unidentifiedQr,
      explanation: pay.unidentifiedQr
        ? "QR payload lacks a verified beneficiary name."
        : "No unidentified QR observed.",
    },
    p14: {
      triggered: pay.inconsistentMethod,
      explanation: pay.inconsistentMethod
        ? "Payment method is inconsistent with the claimed institutional or commercial service."
        : "Payment method is consistent or no payment was advertised.",
    },
    p15: {
      triggered: pay.identifierChurn,
      explanation: pay.identifierChurn
        ? "Payment identifiers appear to rotate across sessions or related sites."
        : "No identifier churn observed in this capture.",
    },
    p16: {
      triggered: pay.embeddedInImage,
      explanation: pay.embeddedInImage
        ? "Payment details are embedded in images or free text rather than a recognised checkout."
        : "Payment details were not image/text embedded.",
    },
  };

  const flags = scoring.paymentRules.map((rule) => {
    const evaluation = evaluations[rule.id] ?? {
      triggered: false,
      explanation: "Rule not evaluated.",
    };
    return {
      id: rule.id,
      name: rule.name,
      triggered: rule.enabled && evaluation.triggered && pay.modes.length > 0,
      explanation: evaluation.explanation,
      weight: rule.weight,
    };
  });

  const applicable = flags.filter((flag) => scoring.paymentRules.find((rule) => rule.id === flag.id)?.enabled);
  const weightedApplicable = applicable.reduce((sum, flag) => sum + flag.weight, 0);
  const weightedTriggered = flags.filter((flag) => flag.triggered).reduce((sum, flag) => sum + flag.weight, 0);
  const paymentRiskPct =
    pay.modes.length === 0 || weightedApplicable === 0
      ? 0
      : Math.round((weightedTriggered / weightedApplicable) * 100);

  return {
    modes: pay.modes,
    gateway: pay.gateway,
    gatewayDomain: pay.gatewayDomain,
    beneficiaryVisible: pay.beneficiaryVisible,
    anonymous: pay.anonymous,
    suspicious: flags.some((flag) => flag.triggered),
    illegalGateway: pay.illegalGateway,
    upiIds: pay.upiIds,
    qrPayload: pay.qrPayload,
    qrDecoded: pay.qrDecoded,
    flags,
    redFlagCount: flags.filter((flag) => flag.triggered).length,
    paymentRiskPct,
  };
}
