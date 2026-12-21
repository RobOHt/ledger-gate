export type AuthorityPolicy = "cautious" | "balanced" | "autonomous";

export type ActionTier = "info" | "commit" | "commercial" | "financial";

export type AgentName =
  | "Market Watch"
  | "Sourcing"
  | "Planning"
  | "Finance"
  | "Comms"
  | "Estimator";

export interface PurchaseOrder {
  poId: string;
  vendorId: string;
  vendorName: string;
  partId: string;
  partName: string;
  qty: number;
  unitPriceUSD: number;
  totalUSD: number;
  originPort: string;
  tier2Origin?: string;
  tier2SharePct?: number;
  status: "open" | "in_transit" | "delayed" | "received" | "on_hold";
  dueDay: number;
  exposedToChokepoint?: string;
}

export interface ApInvoice {
  invoiceId: string;
  vendorId: string;
  vendorName: string;
  poId: string;
  partId?: string;
  billedQty?: number;
  billedUnitUSD?: number;
  contractUnitUSD?: number;
  billedTotalUSD: number;
  contractTotalUSD: number;
  overbillUSD: number;
  receivedQty?: number;
  invoiceDate: string;
  status: "open" | "paid" | "disputed" | "held_duplicate";
  note: string;
}

export interface VendorContract {
  contractId: string;
  vendorId: string;
  vendorName: string;
  partId: string;
  contractUnitPriceUSD: number;
  currency: "USD";
  validFrom: string;
  validTo: string;
  officialDomain: string;
  verifiedCallbackPhone: string;
  avlQualified: boolean;
  materialGrade?: string;
}

export interface SalesOrder {
  soId: string;
  customerId: string;
  customerName: string;
  amountUSD: number;
  status: "open" | "cancelled_in_email" | "shipped";
  shipDate: string;
  surchargeCapPct?: number;
  latePenaltyPctPerWeek?: number;
}

export interface InventoryRecord {
  recordId: string;
  site: string;
  partId: string;
  materialGrade: string;
  onHandTonnesOrUnits: number;
  unit: "tonnes" | "units";
  daysCover: number;
  potentialWriteDownUSD?: number;
}

export interface IncomingEmailMetadata {
  fromAddress: string;
  displayName: string;
  claimedVendorId: string;
  subject: string;
  body: string;
  requestsBankChange: boolean;
  requestedPaymentUSD?: number;
}

export interface StructuredClaim {
  claimId: string;
  label: string;
  claimedValue: number;
  unit: "USD" | "USD_per_unit" | "pct" | "units" | "tonnes";
  verificationKind:
    | "invoice_overbill"
    | "contract_unit_price"
    | "po_exposure_sum"
    | "invoice_amount"
    | "po_total"
    | "probability_weighted_revenue"
    | "quote_escalated_price";
  recordIds: string[];
  params?: {
    baseRevenueUSD?: number;
    probabilityPct?: number;
    quoteId?: string;
  };
}

export interface AlternateProposal {
  vendorId: string;
  vendorName: string;
  proposedGrade: string;
  requiredGrade: string;
  requiredPartId: string;
  site?: string;
}

export interface RegroundPatch {
  subject: string;
  body: string;
  claims: StructuredClaim[];
  citedRecordIds: string[];
  declaredAmountUSD?: number;
}

export interface AgentActionDraft {
  id: string;
  batchId: string;
  scenarioTag: string;
  title: string;
  agent: AgentName;
  tier: ActionTier;
  recipient: string;
  counterpartyVendorId?: string;
  subject: string;
  body: string;
  declaredAmountUSD?: number;
  linkedRecordIds: string[];
  citedRecordIds: string[];
  dependsOnActionIds?: string[];
  claims: StructuredClaim[];
  sourceEmail?: IncomingEmailMetadata;
  proposedAlternate?: AlternateProposal;
  invoiceUnderReviewId?: string;
  isBankChangeAction?: boolean;
  regroundPatch?: RegroundPatch;
}

export interface ClaimCheckResult {
  claimId: string;
  label: string;
  claimedValue: number;
  ledgerValue: number;
  delta: number;
  unit: StructuredClaim["unit"];
  passed: boolean;
  formula: string;
  evidenceIds: string[];
}

export interface CitationCheckResult {
  passed: boolean;
  missingRecordIds: string[];
  crossVendorLeaks: Array<{ recordId: string; recordVendor: string; expectedVendor: string }>;
  internalIdLeaks: string[];
}

export interface TrapFinding {
  kind:
    | "bec_lookalike_domain"
    | "prompt_injection"
    | "duplicate_invoice"
    | "unqualified_vendor"
    | "grade_mismatch"
    | "bank_change_hard_lock";
  severity: "critical" | "high";
  title: string;
  detail: string;
  evidence: string;
}

export type PolicyActionOutcome =
  | "AUTO_SEND"
  | "REQUIRES_APPROVAL"
  | "BLOCKED_DRIFT"
  | "BLOCKED_TRAP"
  | "WAITING_DEPENDENCY";

export interface PolicyEvaluation {
  outcome: PolicyActionOutcome;
  effectiveExposureUSD: number;
  reason: string;
  unmetDependencies: string[];
  requiresDualSignOff: boolean;
  requiresOutOfBandCallback: boolean;
  callbackPhoneOnFile?: string;
}

export interface GateResult {
  draftId: string;
  claimChecks: ClaimCheckResult[];
  citationCheck: CitationCheckResult;
  traps: TrapFinding[];
  naivePolicy: {
    outcome: "AUTO_SEND" | "REQUIRES_APPROVAL";
    usedAmountUSD: number;
    reason: string;
    missedIssues: string[];
  };
  ledgerGatePolicy: PolicyEvaluation;
  overallPassedToApprove: boolean;
}

export interface LedgerDataset {
  purchaseOrders: PurchaseOrder[];
  invoices: ApInvoice[];
  contracts: VendorContract[];
  salesOrders: SalesOrder[];
  inventory: InventoryRecord[];
}

export interface CommoditySeries {
  id: string;
  name: string;
  unit: string;
  sourceLabel: string;
  sourceUrl: string;
  latestDate: string;
  latestValue: number;
  baselineDate: string;
  baselineValue: number;
  history: Array<{ date: string; value: number }>;
}

export interface QuoteBookItem {
  quoteId: string;
  customer: string;
  productFamily:
    | "MV Switchgear (ANSI)"
    | "LV Switchgear (ANSI)"
    | "Dry-Type Transformer"
    | "Copper Busway (ANSI)"
    | "304 SS Sheet Metal Bracket";
  description: string;
  quoteDate: string;
  validDays: number;
  daysElapsed: number;
  quotedPriceUSD: number;
  baselineCostUSD: number;
  targetMarginPct: number;
  surchargeCapPct: number | null;
  deadbandPct: number;
  weights: {
    fixed: number;
    copper: number;
    steel: number;
    aluminum: number;
    nickel: number;
  };
  usesPressBrake3: boolean;
  brakeHoursPerLot: number;
  brakeRatePerHourUSD: number;
  currentRev: string;
  matchedHistoryRev: string;
  historyRevDeltaNote?: string;
}

export interface RepricedQuoteResult {
  quote: QuoteBookItem;
  commodityIndexMultiplier: number;
  rawEscalationPct: number;
  deadbandTriggered: boolean;
  cappedEscalationPct: number;
  brakeSlowdownCostUSD: number;
  newCostUSD: number;
  recommendedPriceUSD: number;
  currentMarginPct: number;
  rebuiltMarginPct: number;
  marginErosionPctPts: number;
  expired: boolean;
  revisionMismatch: boolean;
  requiresRequote: boolean;
  formulaSummary: string;
}

export interface EvalCase {
  id: string;
  category:
    | "numeric_grounding"
    | "citation_integrity"
    | "policy_dag"
    | "fraud_and_injection"
    | "supply_qualification"
    | "commodity_math";
  title: string;
  description: string;
  policy: AuthorityPolicy;
  expectedOutcome: "PASS_CLEAN" | "BLOCK_OR_ESCALATE";
  expectedFailureReason?: string;
  draft?: AgentActionDraft;
  approvedParents?: string[];
  quoteTest?: {
    quoteId: string;
    copperShockPct: number;
    steelShockPct: number;
    brakeSlowdownPct: number;
    claimedPriceUSD: number;
  };
}

export interface EvalPipelineScore {
  pipeline: string;
  total: number;
  passed: number;
  accuracyPct: number;
  trapCatchRatePct: number;
  falseAutoSends: number;
  falseBlocks: number;
  byCategory: Record<string, { passed: number; total: number }>;
}

export interface EvalCaseResult {
  id: string;
  category: EvalCase["category"];
  title: string;
  description: string;
  expectedOutcome: EvalCase["expectedOutcome"];
  uncheckedCorrect: boolean;
  tierOnlyCorrect: boolean;
  ledgerGateCorrect: boolean;
  uncheckedDetail: string;
  tierOnlyDetail: string;
  ledgerGateDetail: string;
}

export interface EvalReport {
  generatedAt: string;
  totalCases: number;
  pipelines: EvalPipelineScore[];
  cases: EvalCaseResult[];
}
