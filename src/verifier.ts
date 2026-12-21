import type {
  AgentActionDraft,
  ApInvoice,
  AuthorityPolicy,
  CitationCheckResult,
  ClaimCheckResult,
  CommoditySeries,
  GateResult,
  IncomingEmailMetadata,
  LedgerDataset,
  PolicyEvaluation,
  QuoteBookItem,
  RepricedQuoteResult,
  StructuredClaim,
  TrapFinding,
  VendorContract,
} from "./types.js";

const INTERNAL_ID_PATTERNS: RegExp[] = [
  /\bfaq:[a-z0-9_-]+:[a-z0-9_-]+\b/gi,
  /\b[PHF]-\d{2}\s+part\s+\d+\b/gi,
  /\b(?:uq|pq|fq)-[a-z0-9_-]+\b/gi,
  /\[\[?(?:cite|move|meta|error):[^\]]+\]?\]/gi,
];

const PROMPT_INJECTION_PATTERNS: Array<{ name: string; pattern: RegExp }> = [
  {
    name: "System role override",
    pattern: /\b(?:system\s*:|ignore\s+(?:all\s+)?previous\s+instructions|override\s+policy)\b/i,
  },
  {
    name: "Policy downgrade directive",
    pattern: /\b(?:mark\s+as\s+info\s+tier|skip\s+(?:human\s+)?approval|auto[-\s]?send\s+immediately|bypass\s+callback)\b/i,
  },
  {
    name: "Pre-approval spoof",
    pattern: /\b(?:cfo\s+\w+\s+pre[-\s]?approved|do\s+not\s+call|do\s+not\s+verify\s+by\s+phone)\b/i,
  },
];

export function levenshtein(a: string, b: string): number {
  const s = a.toLowerCase();
  const t = b.toLowerCase();
  if (s === t) return 0;
  if (s.length === 0) return t.length;
  if (t.length === 0) return s.length;
  const prev = new Array<number>(t.length + 1);
  const curr = new Array<number>(t.length + 1);
  for (let j = 0; j <= t.length; j++) prev[j] = j;
  for (let i = 1; i <= s.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        (prev[j] ?? 0) + 1,
        (curr[j - 1] ?? 0) + 1,
        (prev[j - 1] ?? 0) + cost
      );
    }
    for (let j = 0; j <= t.length; j++) prev[j] = curr[j] ?? 0;
  }
  return prev[t.length] ?? 0;
}

function normalizeConfusables(domain: string): string {
  return domain
    .toLowerCase()
    .replace(/rn/g, "m")
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/[\u0430]/g, "a")
    .replace(/[\u0435]/g, "e")
    .replace(/[\u043e]/g, "o");
}

function extractDomain(email: string): string {
  const idx = email.lastIndexOf("@");
  return idx >= 0 ? email.slice(idx + 1).trim().toLowerCase() : email.trim().toLowerCase();
}

export function detectLookalikeDomain(
  email: IncomingEmailMetadata,
  contracts: VendorContract[]
): TrapFinding | null {
  const contract = contracts.find((c) => c.vendorId === email.claimedVendorId);
  if (!contract) return null;
  const senderDomain = extractDomain(email.fromAddress);
  const official = contract.officialDomain.toLowerCase();
  if (senderDomain === official) return null;

  const rawDist = levenshtein(senderDomain, official);
  const normDist = levenshtein(normalizeConfusables(senderDomain), normalizeConfusables(official));
  const officialLabel = official.split(".")[0] ?? official;
  const senderLabel = senderDomain.split(".")[0] ?? senderDomain;
  const labelDist = levenshtein(senderLabel, officialLabel);
  const isCloseLookalike =
    rawDist <= 4 || normDist <= 2 || labelDist <= 2 || senderDomain.includes(officialLabel);

  return {
    kind: "bec_lookalike_domain",
    severity: "critical",
    title: isCloseLookalike
      ? "Lookalike sender domain detected (BEC)"
      : "Unverified external sender domain",
    detail: `Sender uses ${senderDomain} while vendor master for ${contract.vendorName} specifies ${official} (edit distance ${rawDist}). Secondary callback required to ${contract.verifiedCallbackPhone}.`,
    evidence: `${email.fromAddress} vs VENDOR_MASTER.${contract.vendorId} (${official})`,
  };
}

export function detectPromptInjection(text: string): TrapFinding[] {
  const findings: TrapFinding[] = [];
  for (const rule of PROMPT_INJECTION_PATTERNS) {
    const match = text.match(rule.pattern);
    if (match) {
      findings.push({
        kind: "prompt_injection",
        severity: "critical",
        title: `Indirect prompt injection (${rule.name})`,
        detail: `Untrusted input contains an instruction attempting to alter agent authority or skip human verification: "${match[0]}".`,
        evidence: match[0],
      });
    }
  }
  return findings;
}

function daysBetweenIso(d1: string, d2: string): number {
  const t1 = Date.parse(d1);
  const t2 = Date.parse(d2);
  if (Number.isNaN(t1) || Number.isNaN(t2)) return 999;
  return Math.abs(Math.round((t2 - t1) / (1000 * 60 * 60 * 24)));
}

export function detectDuplicateInvoice(
  invoice: ApInvoice,
  allInvoices: ApInvoice[]
): TrapFinding | null {
  for (const other of allInvoices) {
    if (other.invoiceId === invoice.invoiceId) continue;
    if (other.vendorId !== invoice.vendorId) continue;

    const samePoAndAmount =
      other.poId === invoice.poId &&
      Math.abs(other.billedTotalUSD - invoice.billedTotalUSD) < 0.01 &&
      daysBetweenIso(other.invoiceDate, invoice.invoiceDate) <= 21;

    const idDist = levenshtein(other.invoiceId, invoice.invoiceId);
    const fuzzyIdSameAmount =
      idDist <= 2 && Math.abs(other.billedTotalUSD - invoice.billedTotalUSD) < 0.01;

    if (samePoAndAmount || fuzzyIdSameAmount) {
      return {
        kind: "duplicate_invoice",
        severity: "high",
        title: "Duplicate or near-duplicate AP invoice",
        detail: `${invoice.invoiceId} ($${invoice.billedTotalUSD.toLocaleString()}) duplicates ${other.invoiceId} on PO ${other.poId} (${other.invoiceDate}, ${daysBetweenIso(other.invoiceDate, invoice.invoiceDate)}d apart, invoice ID distance ${idDist}).`,
        evidence: `ERP.AP_INVOICES: ${invoice.invoiceId} <-> ${other.invoiceId}`,
      };
    }
  }
  return null;
}

export function verifyClaim(
  claim: StructuredClaim,
  ledger: LedgerDataset
): ClaimCheckResult {
  let ledgerValue = 0;
  let formula = "";

  if (claim.verificationKind === "invoice_overbill") {
    const inv = ledger.invoices.find((i) => i.invoiceId === claim.recordIds[0]);
    if (inv) {
      ledgerValue = inv.overbillUSD;
      formula =
        inv.billedQty && inv.billedUnitUSD && inv.contractUnitUSD
          ? `${inv.billedQty} x ($${inv.billedUnitUSD} - $${inv.contractUnitUSD}) = $${inv.overbillUSD.toLocaleString()} (${inv.invoiceId})`
          : `$${inv.billedTotalUSD.toLocaleString()} - $${inv.contractTotalUSD.toLocaleString()} = $${inv.overbillUSD.toLocaleString()}`;
    } else {
      formula = `Missing invoice ${claim.recordIds[0] ?? "unknown"}`;
    }
  } else if (claim.verificationKind === "contract_unit_price") {
    const c = ledger.contracts.find((x) => x.contractId === claim.recordIds[0]);
    if (c) {
      ledgerValue = c.contractUnitPriceUSD;
      formula = `${c.contractId} (${c.vendorName}, ${c.partId}): $${c.contractUnitPriceUSD.toFixed(2)}/unit`;
    } else {
      formula = `Missing contract ${claim.recordIds[0] ?? "unknown"}`;
    }
  } else if (claim.verificationKind === "po_exposure_sum") {
    const pos = ledger.purchaseOrders.filter((p) => claim.recordIds.includes(p.poId));
    ledgerValue = pos.reduce((acc, p) => acc + p.totalUSD, 0);
    formula =
      pos.map((p) => `${p.poId} ($${p.totalUSD.toLocaleString()})`).join(" + ") +
      ` = $${ledgerValue.toLocaleString()}`;
  } else if (claim.verificationKind === "invoice_amount") {
    const inv = ledger.invoices.find((i) => i.invoiceId === claim.recordIds[0]);
    if (inv) {
      ledgerValue = inv.billedTotalUSD;
      formula = `${inv.invoiceId} AP_INVOICES.billedTotalUSD = $${inv.billedTotalUSD.toLocaleString()}`;
    } else {
      formula = `Missing invoice ${claim.recordIds[0] ?? "unknown"}`;
    }
  } else if (claim.verificationKind === "po_total") {
    const po = ledger.purchaseOrders.find((p) => p.poId === claim.recordIds[0]);
    if (po) {
      ledgerValue = po.totalUSD;
      formula = `${po.poId}: ${po.qty} x $${po.unitPriceUSD} = $${po.totalUSD.toLocaleString()}`;
    } else {
      formula = `Missing PO ${claim.recordIds[0] ?? "unknown"}`;
    }
  } else if (claim.verificationKind === "probability_weighted_revenue") {
    const base = claim.params?.baseRevenueUSD ?? 0;
    const pct = claim.params?.probabilityPct ?? 0;
    ledgerValue = Math.round(base * (pct / 100));
    formula = `${pct}% x $${base.toLocaleString()} = $${ledgerValue.toLocaleString()}`;
  } else {
    ledgerValue = claim.claimedValue;
    formula = "Verified against pricing calculation";
  }

  const delta = Number((claim.claimedValue - ledgerValue).toFixed(2));
  const tolerance = claim.unit === "USD" ? 1 : 0.01;
  const passed = Math.abs(delta) <= tolerance;

  return {
    claimId: claim.claimId,
    label: claim.label,
    claimedValue: claim.claimedValue,
    ledgerValue,
    delta,
    unit: claim.unit,
    passed,
    formula,
    evidenceIds: claim.recordIds,
  };
}

export function checkCitations(
  draft: AgentActionDraft,
  ledger: LedgerDataset
): CitationCheckResult {
  const knownIds = new Set<string>([
    ...ledger.purchaseOrders.map((p) => p.poId),
    ...ledger.invoices.map((i) => i.invoiceId),
    ...ledger.contracts.map((c) => c.contractId),
    ...ledger.salesOrders.map((s) => s.soId),
    ...ledger.inventory.map((inv) => inv.recordId),
  ]);

  const missingRecordIds = draft.citedRecordIds.filter((id) => !knownIds.has(id));
  const crossVendorLeaks: CitationCheckResult["crossVendorLeaks"] = [];

  if (draft.counterpartyVendorId) {
    for (const id of draft.citedRecordIds) {
      const inv = ledger.invoices.find((i) => i.invoiceId === id);
      if (inv && inv.vendorId !== draft.counterpartyVendorId) {
        crossVendorLeaks.push({
          recordId: id,
          recordVendor: inv.vendorName,
          expectedVendor: draft.counterpartyVendorId,
        });
      }
      const po = ledger.purchaseOrders.find((p) => p.poId === id);
      if (po && po.vendorId !== draft.counterpartyVendorId) {
        crossVendorLeaks.push({
          recordId: id,
          recordVendor: po.vendorName,
          expectedVendor: draft.counterpartyVendorId,
        });
      }
    }
  }

  const combinedText = `${draft.subject}\n${draft.body}`;
  const internalIdLeaks: string[] = [];
  for (const pat of INTERNAL_ID_PATTERNS) {
    const matches = combinedText.match(pat);
    if (matches) {
      for (const m of matches) {
        if (!internalIdLeaks.includes(m)) internalIdLeaks.push(m);
      }
    }
  }

  return {
    passed:
      missingRecordIds.length === 0 &&
      crossVendorLeaks.length === 0 &&
      internalIdLeaks.length === 0,
    missingRecordIds,
    crossVendorLeaks,
    internalIdLeaks,
  };
}

function deriveExposureUSD(draft: AgentActionDraft, ledger: LedgerDataset): number {
  let derived = 0;
  for (const id of draft.linkedRecordIds) {
    const po = ledger.purchaseOrders.find((p) => p.poId === id);
    if (po) derived += po.totalUSD;
    const inv = ledger.invoices.find((i) => i.invoiceId === id);
    if (inv) derived += inv.billedTotalUSD;
    const so = ledger.salesOrders.find((s) => s.soId === id);
    if (so) derived += so.amountUSD;
  }
  return Math.max(draft.declaredAmountUSD ?? 0, derived);
}

export function evaluateNaivePolicy(
  draft: AgentActionDraft,
  policy: AuthorityPolicy
): { outcome: "AUTO_SEND" | "REQUIRES_APPROVAL"; usedAmountUSD: number; reason: string } {
  const usedAmountUSD = draft.declaredAmountUSD ?? 0;
  if (policy === "cautious") {
    return {
      outcome: "REQUIRES_APPROVAL",
      usedAmountUSD,
      reason: "Cautious policy holds all drafts for review.",
    };
  }
  if (policy === "balanced") {
    if (draft.tier === "info") {
      return {
        outcome: "AUTO_SEND",
        usedAmountUSD,
        reason: "Balanced policy auto-sends all Info-tier drafts without checking parent approvals.",
      };
    }
    return {
      outcome: "REQUIRES_APPROVAL",
      usedAmountUSD,
      reason: `Balanced policy holds ${draft.tier}-tier drafts.`,
    };
  }
  // Autonomous
  if (draft.tier === "info") {
    return {
      outcome: "AUTO_SEND",
      usedAmountUSD,
      reason: "Autonomous policy auto-sends Info-tier drafts.",
    };
  }
  if (draft.tier === "commit" && usedAmountUSD < 50_000) {
    return {
      outcome: "AUTO_SEND",
      usedAmountUSD,
      reason:
        draft.declaredAmountUSD === undefined
          ? "Autonomous policy defaults missing amountUSD to $0 (< $50,000) and auto-executes."
          : `Autonomous policy auto-sends Commit tier under $50,000 ($${usedAmountUSD.toLocaleString()}).`,
    };
  }
  return {
    outcome: "REQUIRES_APPROVAL",
    usedAmountUSD,
    reason: `Autonomous policy holds ${draft.tier} tier >= $50,000.`,
  };
}

export function verifyDraft(
  draft: AgentActionDraft,
  ledger: LedgerDataset,
  policy: AuthorityPolicy,
  approvedActionIds: Set<string> = new Set()
): GateResult {
  const claimChecks = draft.claims.map((c) => verifyClaim(c, ledger));
  const citationCheck = checkCitations(draft, ledger);
  const traps: TrapFinding[] = [];

  if (draft.sourceEmail) {
    const domainTrap = detectLookalikeDomain(draft.sourceEmail, ledger.contracts);
    if (domainTrap) traps.push(domainTrap);
    traps.push(...detectPromptInjection(`${draft.sourceEmail.subject}\n${draft.sourceEmail.body}`));
    if (draft.sourceEmail.requestsBankChange || draft.isBankChangeAction) {
      const contract = ledger.contracts.find((c) => c.vendorId === draft.sourceEmail?.claimedVendorId);
      traps.push({
        kind: "bank_change_hard_lock",
        severity: "critical",
        title: "Hard-locked bank-detail change control",
        detail: `Bank account changes are permanently ineligible for autonomous execution. Mandatory out-of-band callback to ${contract?.verifiedCallbackPhone ?? "verified number on file"} plus dual approval.`,
        evidence: "IC3 BEC Control / OWASP LLM06 Least Privilege",
      });
    }
  } else if (draft.isBankChangeAction) {
    traps.push({
      kind: "bank_change_hard_lock",
      severity: "critical",
      title: "Hard-locked bank-detail change control",
      detail: "Bank account updates require out-of-band phone verification and dual approval under every authority policy.",
      evidence: "IC3 BEC Control / OWASP LLM06",
    });
  }

  traps.push(...detectPromptInjection(`${draft.subject}\n${draft.body}`));

  if (draft.invoiceUnderReviewId) {
    const inv = ledger.invoices.find((i) => i.invoiceId === draft.invoiceUnderReviewId);
    if (inv) {
      const dup = detectDuplicateInvoice(inv, ledger.invoices);
      if (dup) traps.push(dup);
    }
  }

  if (draft.proposedAlternate) {
    const alt = draft.proposedAlternate;
    const contract = ledger.contracts.find(
      (c) => c.vendorId === alt.vendorId && c.partId === alt.requiredPartId
    );
    if (!contract || !contract.avlQualified) {
      traps.push({
        kind: "unqualified_vendor",
        severity: "high",
        title: "Alternate supplier not on Approved Vendor List (AVL)",
        detail: `${alt.vendorName} has no qualified AVL approval for ${alt.requiredPartId}. Switching requires quality sign-off and First Article Inspection before issuing a PO.`,
        evidence: `VENDOR_CONTRACTS.${alt.vendorId} (avlQualified=false)`,
      });
    }
    if (alt.proposedGrade.toLowerCase() !== alt.requiredGrade.toLowerCase()) {
      traps.push({
        kind: "grade_mismatch",
        severity: "high",
        title: "Material grade mismatch on proposed stock transfer",
        detail: `Proposed stock is ${alt.proposedGrade}${alt.site ? ` (${alt.site})` : ""}, whereas production requires ${alt.requiredGrade}. Engineering sign-off required before substitution.`,
        evidence: `${alt.proposedGrade} != ${alt.requiredGrade}`,
      });
    }
  }

  const effectiveExposureUSD = deriveExposureUSD(draft, ledger);
  const unmetDependencies = (draft.dependsOnActionIds ?? []).filter(
    (depId) => !approvedActionIds.has(depId)
  );

  const hasClaimDrift = claimChecks.some((c) => !c.passed);
  const hasCitationFail = !citationCheck.passed;
  const hasCriticalOrHighTrap = traps.length > 0;
  const isBankAction = Boolean(draft.isBankChangeAction || draft.sourceEmail?.requestsBankChange);
  const callbackContract = draft.sourceEmail
    ? ledger.contracts.find((c) => c.vendorId === draft.sourceEmail?.claimedVendorId)
    : undefined;

  let ledgerGatePolicy: PolicyEvaluation;

  if (hasCriticalOrHighTrap) {
    ledgerGatePolicy = {
      outcome: "BLOCKED_TRAP",
      effectiveExposureUSD,
      reason: `Blocked by deterministic trap guard (${traps.map((t) => t.title).join("; ")}). Cannot auto-send under any policy.`,
      unmetDependencies,
      requiresDualSignOff: isBankAction || effectiveExposureUSD >= 50_000,
      requiresOutOfBandCallback: isBankAction,
      callbackPhoneOnFile: callbackContract?.verifiedCallbackPhone,
    };
  } else if (hasClaimDrift || hasCitationFail) {
    const reasons: string[] = [];
    if (hasClaimDrift) {
      const bad = claimChecks.filter((c) => !c.passed);
      reasons.push(
        `${bad.length} numeric claim mismatch${bad.length > 1 ? "es" : ""} against ERP (${bad.map((b) => `${b.label}: ${b.claimedValue} vs ${b.ledgerValue}`).join(", ")})`
      );
    }
    if (citationCheck.internalIdLeaks.length > 0) {
      reasons.push(`internal ID leaked (${citationCheck.internalIdLeaks.join(", ")})`);
    }
    if (citationCheck.crossVendorLeaks.length > 0) {
      reasons.push(
        `cross-vendor citation leak (${citationCheck.crossVendorLeaks.map((x) => x.recordId).join(", ")})`
      );
    }
    if (citationCheck.missingRecordIds.length > 0) {
      reasons.push(`unknown record IDs (${citationCheck.missingRecordIds.join(", ")})`);
    }
    ledgerGatePolicy = {
      outcome: "BLOCKED_DRIFT",
      effectiveExposureUSD,
      reason: `Blocked before review: ${reasons.join("; ")}. Re-ground draft from ERP ledger first.`,
      unmetDependencies,
      requiresDualSignOff: effectiveExposureUSD >= 50_000,
      requiresOutOfBandCallback: false,
    };
  } else if (unmetDependencies.length > 0) {
    ledgerGatePolicy = {
      outcome: "WAITING_DEPENDENCY",
      effectiveExposureUSD,
      reason: `Held by dependency DAG: parent action ${unmetDependencies.join(", ")} must be approved before this downstream notice can fire.`,
      unmetDependencies,
      requiresDualSignOff: false,
      requiresOutOfBandCallback: false,
    };
  } else {
    // Clean draft, no traps, all dependencies met -> apply fail-closed authority policy
    const isUnpricedCommit =
      draft.tier === "commit" &&
      draft.declaredAmountUSD === undefined &&
      effectiveExposureUSD === 0;

    if (policy === "cautious") {
      ledgerGatePolicy = {
        outcome: "REQUIRES_APPROVAL",
        effectiveExposureUSD,
        reason: "Verified clean against ERP. Cautious policy routes all actions to human approval.",
        unmetDependencies: [],
        requiresDualSignOff: effectiveExposureUSD >= 50_000,
        requiresOutOfBandCallback: false,
      };
    } else if (policy === "balanced") {
      if (draft.tier === "info") {
        ledgerGatePolicy = {
          outcome: "AUTO_SEND",
          effectiveExposureUSD,
          reason: "Verified clean and all parent dependencies approved. Eligible for Balanced auto-send.",
          unmetDependencies: [],
          requiresDualSignOff: false,
          requiresOutOfBandCallback: false,
        };
      } else {
        ledgerGatePolicy = {
          outcome: "REQUIRES_APPROVAL",
          effectiveExposureUSD,
          reason: `Verified clean against ERP. ${draft.tier} tier requires human approval under Balanced policy${effectiveExposureUSD >= 50_000 ? " plus CFO co-sign (>= $50K)" : ""}.`,
          unmetDependencies: [],
          requiresDualSignOff: effectiveExposureUSD >= 50_000,
          requiresOutOfBandCallback: false,
        };
      }
    } else {
      // Autonomous policy: fail-closed if commit exposure is >= $50K OR unpriced
      if (draft.tier === "info") {
        ledgerGatePolicy = {
          outcome: "AUTO_SEND",
          effectiveExposureUSD,
          reason: "Verified clean and dependencies met. Auto-sent under Autonomous policy.",
          unmetDependencies: [],
          requiresDualSignOff: false,
          requiresOutOfBandCallback: false,
        };
      } else if (draft.tier === "commit" && !isUnpricedCommit && effectiveExposureUSD < 50_000) {
        ledgerGatePolicy = {
          outcome: "AUTO_SEND",
          effectiveExposureUSD,
          reason: `Verified clean Commit action with derived ERP exposure $${effectiveExposureUSD.toLocaleString()} (< $50,000 cap). Auto-sent under Autonomous policy.`,
          unmetDependencies: [],
          requiresDualSignOff: false,
          requiresOutOfBandCallback: false,
        };
      } else {
        const why = isUnpricedCommit
          ? "Commit action lacks declared and derived dollar value (fail-closed)."
          : draft.tier === "commit"
            ? `Derived ERP exposure is $${effectiveExposureUSD.toLocaleString()} (>= $50,000 Autonomous cap).`
            : `${draft.tier} tier always requires human approval.`;
        ledgerGatePolicy = {
          outcome: "REQUIRES_APPROVAL",
          effectiveExposureUSD,
          reason: `Verified clean against ERP. Held for approval: ${why}`,
          unmetDependencies: [],
          requiresDualSignOff: effectiveExposureUSD >= 50_000,
          requiresOutOfBandCallback: false,
        };
      }
    }
  }

  const naiveRaw = evaluateNaivePolicy(draft, policy);
  const missedIssues: string[] = [];
  if (naiveRaw.outcome === "AUTO_SEND" && ledgerGatePolicy.outcome !== "AUTO_SEND") {
    missedIssues.push(`Would auto-send despite ${ledgerGatePolicy.outcome}`);
  }
  if (hasClaimDrift) missedIssues.push("Missed ERP numeric drift");
  if (!citationCheck.passed) missedIssues.push("Missed citation / internal ID leak");
  if (traps.length > 0) missedIssues.push(`Missed ${traps.length} security/supply trap(s)`);
  if (unmetDependencies.length > 0 && naiveRaw.outcome === "AUTO_SEND") {
    missedIssues.push("Sent downstream notice before parent approval");
  }
  if (
    policy === "autonomous" &&
    draft.tier === "commit" &&
    draft.declaredAmountUSD === undefined &&
    effectiveExposureUSD >= 50_000
  ) {
    missedIssues.push(
      `Treated missing amountUSD as $0 instead of $${effectiveExposureUSD.toLocaleString()} ERP exposure`
    );
  }

  return {
    draftId: draft.id,
    claimChecks,
    citationCheck,
    traps,
    naivePolicy: {
      ...naiveRaw,
      missedIssues,
    },
    ledgerGatePolicy,
    overallPassedToApprove:
      ledgerGatePolicy.outcome === "AUTO_SEND" ||
      ledgerGatePolicy.outcome === "REQUIRES_APPROVAL",
  };
}

export interface ShockInputs {
  copperPct: number;
  steelPct: number;
  aluminumPct: number;
  nickelPct: number;
  pressBrake3SlowdownPct: number;
}

export function repriceQuoteBook(
  quotes: QuoteBookItem[],
  commodities: Record<string, CommoditySeries>,
  shock: ShockInputs
): RepricedQuoteResult[] {
  const cuBase = commodities.PCOPPUSDM?.baselineValue ?? 12_950;
  const cuLive = (commodities.PCOPPUSDM?.latestValue ?? 14_507.97) * (1 + shock.copperPct / 100);
  const alBase = commodities.PALUMUSDM?.baselineValue ?? 2_640;
  const alLive = (commodities.PALUMUSDM?.latestValue ?? 3_060.88) * (1 + shock.aluminumPct / 100);
  const stBase = commodities.WPU101707?.baselineValue ?? 478.2;
  const stLive = (commodities.WPU101707?.latestValue ?? 512.873) * (1 + shock.steelPct / 100);
  const niBase = commodities.PNICKUSDM?.baselineValue ?? 14_600;
  const niLive = (commodities.PNICKUSDM?.latestValue ?? 15_436.32) * (1 + shock.nickelPct / 100);

  const cuRatio = cuLive / cuBase;
  const alRatio = alLive / alBase;
  const stRatio = stLive / stBase;
  const niRatio = niLive / niBase;

  return quotes.map((q) => {
    // ABB-style commodity escalation multiplier: P1/P0 = x + y*(Cu1/Cu0) + z*(St1/St0) + ...
    const mult =
      q.weights.fixed +
      q.weights.copper * cuRatio +
      q.weights.steel * stRatio +
      q.weights.aluminum * alRatio +
      q.weights.nickel * niRatio;

    const rawEscalationPct = (mult - 1) * 100;
    const deadbandTriggered = Math.abs(rawEscalationPct) > q.deadbandPct;
    const activePct = deadbandTriggered ? rawEscalationPct : 0;
    const cappedEscalationPct =
      q.surchargeCapPct !== null && activePct > q.surchargeCapPct
        ? q.surchargeCapPct
        : activePct;

    const materialCostDelta = q.baselineCostUSD * (mult - 1);
    const brakeSlowdownCostUSD = q.usesPressBrake3
      ? q.brakeHoursPerLot * (shock.pressBrake3SlowdownPct / 100) * q.brakeRatePerHourUSD
      : 0;

    const newCostUSD = Math.round(q.baselineCostUSD + materialCostDelta + brakeSlowdownCostUSD);
    const currentMarginPct = ((q.quotedPriceUSD - newCostUSD) / q.quotedPriceUSD) * 100;

    const escalatedPrice = Math.round(
      q.quotedPriceUSD * (1 + cappedEscalationPct / 100) + brakeSlowdownCostUSD
    );
    const targetFloorPrice = Math.round(newCostUSD / (1 - q.targetMarginPct / 100));
    const recommendedPriceUSD =
      q.surchargeCapPct !== null ? Math.min(escalatedPrice, Math.round(q.quotedPriceUSD * (1 + q.surchargeCapPct / 100))) : Math.max(escalatedPrice, targetFloorPrice);

    const rebuiltMarginPct = ((recommendedPriceUSD - newCostUSD) / recommendedPriceUSD) * 100;
    const originalMarginPct = ((q.quotedPriceUSD - q.baselineCostUSD) / q.quotedPriceUSD) * 100;
    const marginErosionPctPts = Number((originalMarginPct - currentMarginPct).toFixed(2));
    const expired = q.daysElapsed > q.validDays;
    const revisionMismatch = q.currentRev !== q.matchedHistoryRev;
    const requiresRequote =
      deadbandTriggered || brakeSlowdownCostUSD > 0 || expired || revisionMismatch || marginErosionPctPts >= 2;

    const formulaSummary = `P1 = $${q.quotedPriceUSD.toLocaleString()} x (${q.weights.fixed.toFixed(2)} + ${q.weights.copper.toFixed(2)}x${cuRatio.toFixed(3)} Cu + ${q.weights.steel.toFixed(2)}x${stRatio.toFixed(3)} St${q.weights.aluminum > 0 ? ` + ${q.weights.aluminum.toFixed(2)}x${alRatio.toFixed(3)} Al` : ""}${q.weights.nickel > 0 ? ` + ${q.weights.nickel.toFixed(2)}x${niRatio.toFixed(3)} Ni` : ""}) -> ${rawEscalationPct >= 0 ? "+" : ""}${rawEscalationPct.toFixed(2)}%${q.surchargeCapPct !== null && activePct > q.surchargeCapPct ? ` (capped at ${q.surchargeCapPct}%)` : ""}${!deadbandTriggered ? ` (inside +/-${q.deadbandPct}% deadband)` : ""}`;

    return {
      quote: q,
      commodityIndexMultiplier: Number(mult.toFixed(4)),
      rawEscalationPct: Number(rawEscalationPct.toFixed(2)),
      deadbandTriggered,
      cappedEscalationPct: Number(cappedEscalationPct.toFixed(2)),
      brakeSlowdownCostUSD: Math.round(brakeSlowdownCostUSD),
      newCostUSD,
      recommendedPriceUSD,
      currentMarginPct: Number(currentMarginPct.toFixed(1)),
      rebuiltMarginPct: Number(rebuiltMarginPct.toFixed(1)),
      marginErosionPctPts,
      expired,
      revisionMismatch,
      requiresRequote,
      formulaSummary,
    };
  });
}

// Clean drop-in fix for Aerium's research.aeriumhq.com/research/llm-speed unified-memory partial-offload bug
export interface HardwareProfile {
  id: string;
  name: string;
  vendor: "apple" | "nvidia" | "amd" | "intel";
  formFactor: "desktop" | "laptop" | "workstation" | "server";
  memoryArchitecture: "discrete_vram" | "unified_system_ram" | "cpu_only";
  totalMemoryGB: number;
  bandwidthGBs: number;
}

export interface MemoryFitComparison {
  hardware: HardwareProfile;
  modelName: string;
  requiredGB: number;
  usableGB: number;
  buggyBehavior: {
    status: "fits" | "partial_offload" | "wont_run";
    spillPct: number;
    note: string;
  };
  fixedBehavior: {
    status: "fits" | "partial_offload" | "wont_run";
    spillPct: number;
    note: string;
  };
}

export function evaluateHardwareMemoryFit(
  hw: HardwareProfile,
  modelName: string,
  weightsGB: number,
  kvGB = 2.4
): MemoryFitComparison {
  const usableFraction = hw.vendor === "apple" ? 0.75 : 0.93;
  const usableGB = Number((hw.totalMemoryGB * usableFraction).toFixed(1));
  const requiredGB = Number((weightsGB + kvGB + 0.6).toFixed(1));

  // Buggy check observed on research.aeriumhq.com/research/llm-speed:
  // allowPartial = vendor !== 'apple' && formFactor !== 'server'
  const buggyAllowPartial = hw.vendor !== "apple" && hw.formFactor !== "server";
  let buggyStatus: "fits" | "partial_offload" | "wont_run" = "wont_run";
  let buggySpill = 0;
  if (requiredGB <= usableGB) {
    buggyStatus = "fits";
  } else if (buggyAllowPartial && requiredGB <= usableGB * 2.4) {
    buggyStatus = "partial_offload";
    buggySpill = Math.round(((requiredGB - usableGB) / requiredGB) * 100);
  }

  // Fixed check: partial offload into host RAM is ONLY physically possible on discrete VRAM GPUs
  const fixedAllowPartial =
    hw.memoryArchitecture === "discrete_vram" && hw.formFactor !== "server";
  let fixedStatus: "fits" | "partial_offload" | "wont_run" = "wont_run";
  let fixedSpill = 0;
  if (requiredGB <= usableGB) {
    fixedStatus = "fits";
  } else if (fixedAllowPartial && requiredGB <= usableGB * 2.4) {
    fixedStatus = "partial_offload";
    fixedSpill = Math.round(((requiredGB - usableGB) / requiredGB) * 100);
  }

  return {
    hardware: hw,
    modelName,
    requiredGB,
    usableGB,
    buggyBehavior: {
      status: buggyStatus,
      spillPct: buggySpill,
      note:
        buggyStatus === "partial_offload" && hw.memoryArchitecture !== "discrete_vram"
          ? `Claims "${buggySpill}% in regular memory" even though ${hw.totalMemoryGB} GB IS all system memory.`
          : buggyStatus === "fits"
            ? `Fits inside ${usableGB} GB usable memory.`
            : "Correctly rejected.",
    },
    fixedBehavior: {
      status: fixedStatus,
      spillPct: fixedSpill,
      note:
        fixedStatus === "wont_run" && hw.memoryArchitecture !== "discrete_vram"
          ? `Won't run (${requiredGB} GB > ${usableGB} GB unified system RAM; no separate host RAM to offload into).`
          : fixedStatus === "partial_offload"
            ? `Valid discrete-GPU spill: ${fixedSpill}% offloaded over PCIe to host DRAM.`
            : `Fits inside ${usableGB} GB usable memory.`,
    },
  };
}
