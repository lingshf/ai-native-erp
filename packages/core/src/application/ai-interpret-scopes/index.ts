import { DomainError, checkedCode, checkedTeachingMonth, type TrialStage } from "@erp/core/domain";
import type { CostingPostingScope } from "../costing-posting-repository.ts";
import { interpretScopes, type ScopeEntry } from "./registry.ts";
import type { SettlementPreviewReader } from "./trade-settlement.ts";
import type { ActionPreviewReader } from "./trade-action.ts";
import type {
  CvpContext,
  InsightContext,
  BudgetContext,
  ScenarioContext,
  SegmentContext,
  StatementsContext,
  VarianceContext,
  AgeingContext,
  ReconciliationContext,
  TradeItemContext,
  CloseContext,
  TaxStatementContext,
  FxRevaluationContext,
  FlexibleBudgetContext,
  CapitalBudgetContext,
  ActivityCostingContext,
  BankReconciliationContext,
  ProcessCostingContext,
  BadDebtAllowanceContext,
  SpecialOrderContext,
  InventoryCostingContext,
  MakeOrBuyContext,
  InventoryWriteDownContext,
  JournalEntryContext,
  KeepOrDropContext,
  ProductMixContext,
  InventoryItemContext,
  ProfitAppropriationContext,
  InvestmentCenterContext,
  TradeOrderContext,
  TradeQuoteContext,
  TransferPricingContext,
  TradeInvoiceListContext,
  TradeOrderListContext,
  TradeQuoteListContext,
  DeferredTaxContext,
  TradeInvoiceContext,
  JobCostingContext,
  EquityMethodContext,
  ConsolidationEliminationContext,
  LeaseLiabilityContext,
  CostingPostingContext,
  CostingPostingRefusedContext,
  DebtInvestmentContext,
  FvociDebtContext,
  FairValueInvestmentContext,
  CostingRunContext,
  TradeSettlementContext,
  ExpectedCreditLossContext,
  BondPayableContext,
  TradeActionContext,
  FixedAssetDepreciationContext,
  VariableCostingContext,
  RevenueRecognitionContext,
  LedgerAccountContext,
  LedgerAccountScope,
  BusinessEventContext,
  FxRateContext,
  FxRateScope,
  ChartAccountContext,
  ChartAccountScope,
} from "./contexts.ts";

export type * from "./contexts.ts";
/** AI-04 (D836): one member per scope kind; later slices (AI-05/06, FAMA) add one file each. */
export type AiInterpretScope =
  | { readonly kind: "statements"; readonly stage: TrialStage }
  | { readonly kind: "scenario"; readonly sample: string }
  | { readonly kind: "cvp"; readonly inputs: Readonly<Record<string, string>> }
  | { readonly kind: "insight"; readonly category: string; readonly currency?: string | undefined }
  | { readonly kind: "budget" }
  | { readonly kind: "segment"; readonly dimension: string }
  | { readonly kind: "variance"; readonly inputs: Readonly<Record<string, string>> }
  | { readonly kind: "ageing"; readonly side?: "AP" | "AR" | undefined }
  | { readonly kind: "reconciliation" }
  | { readonly kind: "tradeItem"; readonly itemId: string }
  | { readonly kind: "close" }
  | { readonly kind: "taxStatement" }
  | { readonly kind: "fxRevaluation"; readonly runId: string }
  | { readonly kind: "flexibleBudget"; readonly inputs: Readonly<Record<string, string>> }
  | { readonly kind: "capitalBudget"; readonly inputs: CapitalBudgetScopeInputs }
  | { readonly kind: "activityCosting"; readonly inputs: unknown }
  | { readonly kind: "bankReconciliation"; readonly inputs: unknown }
  | { readonly kind: "processCosting"; readonly inputs: unknown }
  | { readonly kind: "badDebtAllowance"; readonly inputs: unknown }
  | { readonly kind: "specialOrder"; readonly inputs: unknown }
  | { readonly kind: "inventoryCosting"; readonly inputs: unknown }
  | { readonly kind: "makeOrBuy"; readonly inputs: unknown }
  | { readonly kind: "inventoryWriteDown"; readonly inputs: unknown }
  | { readonly kind: "journalEntry"; readonly journalId: string }
  | { readonly kind: "keepOrDrop"; readonly inputs: unknown }
  | { readonly kind: "productMix"; readonly inputs: unknown }
  | { readonly kind: "profitAppropriation"; readonly inputs: unknown }
  | { readonly kind: "investmentCenter"; readonly inputs: unknown }
  | {
      readonly kind: "inventoryItem";
      readonly product: string;
      readonly asOf?: string | undefined;
    }
  | { readonly kind: "tradeOrder"; readonly orderId: string }
  | { readonly kind: "tradeQuote"; readonly quoteId: string }
  | { readonly kind: "transferPricing"; readonly inputs: unknown }
  | {
      readonly kind: "tradeInvoiceList";
      readonly party?: string | undefined;
      readonly side?: "AP" | "AR" | undefined;
      readonly from?: string | undefined;
      readonly to?: string | undefined;
    }
  | {
      readonly kind: "tradeOrderList";
      readonly party?: string | undefined;
      readonly side?: "AP" | "AR" | undefined;
      readonly from?: string | undefined;
      readonly to?: string | undefined;
      readonly invoicing?: "none" | "partial" | "full" | undefined;
    }
  | { readonly kind: "tradeQuoteList" }
  | { readonly kind: "deferredTax"; readonly inputs: unknown }
  | { readonly kind: "tradeInvoice"; readonly documentId: string }
  | { readonly kind: "jobCosting"; readonly inputs: unknown }
  | { readonly kind: "equityMethod"; readonly inputs: unknown }
  | { readonly kind: "consolidationElimination"; readonly inputs: unknown }
  | { readonly kind: "leaseLiability"; readonly inputs: unknown }
  | { readonly kind: "costingPosting"; readonly inputs: unknown }
  | { readonly kind: "debtInvestment"; readonly inputs: unknown }
  | { readonly kind: "fvociDebt"; readonly inputs: unknown }
  | { readonly kind: "fairValueInvestment"; readonly inputs: unknown }
  | { readonly kind: "costingRun"; readonly runId: string }
  | {
      readonly kind: "tradeSettlement";
      readonly command: Readonly<Record<string, unknown>>;
      readonly fingerprint: string;
    }
  | { readonly kind: "expectedCreditLoss"; readonly inputs: unknown }
  | { readonly kind: "bondPayable"; readonly inputs: unknown }
  | {
      readonly kind: "tradeAction";
      readonly command: Readonly<Record<string, unknown>>;
      readonly fingerprint: string;
    }
  | { readonly kind: "fixedAssetDepreciation"; readonly inputs: unknown }
  | { readonly kind: "variableCosting"; readonly inputs: unknown }
  | { readonly kind: "revenueRecognition"; readonly input: unknown }
  | LedgerAccountScope
  | { readonly kind: "businessEvent"; readonly eventId: string }
  | FxRateScope;
  | ChartAccountScope;
/** AI-17 (D1012): the interpretation's clock; a scope that needs the business day reads it once. */
export interface InterpretClock {
  now(): string;
}
/** AI-23 (D1072): the application reads a scope runs besides the repository; each one optional. */
export interface InterpretReaders {
  readonly settlement?: SettlementPreviewReader;
  readonly action?: ActionPreviewReader;
}
/** What a caller sends; `acceptsCapitalBudget` holds it to contracts/capital-budgeting.ts. */
interface CapitalBudgetScopeInputs {
  readonly initialInvestment: string;
  readonly discountRate: string;
  readonly cashFlows: readonly string[];
}
export interface AiInterpretRequest {
  readonly company: string;
  readonly month: string;
  readonly scope: AiInterpretScope;
  readonly question?: string | undefined;
  readonly teaching: boolean;
  readonly language: "zh" | "en";
}
export type AiInterpretContext =
  | StatementsContext
  | ScenarioContext
  | CvpContext
  | InsightContext
  | BudgetContext
  | SegmentContext
  | VarianceContext
  | AgeingContext
  | ReconciliationContext
  | TradeItemContext
  | CloseContext
  | TaxStatementContext
  | FxRevaluationContext
  | FlexibleBudgetContext
  | CapitalBudgetContext
  | ActivityCostingContext
  | BankReconciliationContext
  | ProcessCostingContext
  | BadDebtAllowanceContext
  | SpecialOrderContext
  | InventoryCostingContext
  | MakeOrBuyContext
  | InventoryWriteDownContext
  | JournalEntryContext
  | KeepOrDropContext
  | ProductMixContext
  | ProfitAppropriationContext
  | InvestmentCenterContext
  | InventoryItemContext
  | TradeOrderContext
  | TradeQuoteContext
  | TransferPricingContext
  | TradeInvoiceListContext
  | TradeOrderListContext
  | TradeQuoteListContext
  | DeferredTaxContext
  | TradeInvoiceContext
  | JobCostingContext
  | EquityMethodContext
  | ConsolidationEliminationContext
  | LeaseLiabilityContext
  | CostingPostingContext
  | CostingPostingRefusedContext
  | DebtInvestmentContext
  | FvociDebtContext
  | FairValueInvestmentContext
  | CostingRunContext
  | TradeSettlementContext
  | ExpectedCreditLossContext
  | BondPayableContext
  | TradeActionContext
  | FixedAssetDepreciationContext
  | VariableCostingContext
  | RevenueRecognitionContext
  | LedgerAccountContext
  | BusinessEventContext
  | FxRateContext;
  | ChartAccountContext;

export function checkedInterpretRequest(input: AiInterpretRequest): ScopeEntry {
  checkedCode(input.company);
  checkedTeachingMonth(input.month);
  const scope = Object.hasOwn(interpretScopes, input.scope?.kind)
    ? interpretScopes[input.scope.kind]
    : undefined;
  if (
    !scope?.accepts(input) ||
    typeof input.teaching !== "boolean" ||
    !["zh", "en"].includes(input.language) ||
    (input.question !== undefined &&
      (typeof input.question !== "string" || input.question.length > 500))
  )
    throw new DomainError("INVALID_INPUT");
  return scope;
}

export function readInterpretContext(
  repo: CostingPostingScope,
  input: AiInterpretRequest,
  clock?: InterpretClock,
  readers?: InterpretReaders,
) {
  return checkedInterpretRequest(input).read(repo, input, clock, readers);
}
