import type { TrialStage } from "@erp/core/domain";
import type {
  ChartAccountScope,
  DimensionConfigScope,
  FxRateScope,
  LedgerAccountScope,
  TradeConfigScope,
  CashForecastScope,
  BankStatementInterpretScope,
  DeferralScheduleInterpretScope,
} from "./contexts.ts";

/** What a caller sends; `acceptsCapitalBudget` holds it to contracts/capital-budgeting.ts. */
interface CapitalBudgetScopeInputs {
  readonly initialInvestment: string;
  readonly discountRate: string;
  readonly cashFlows: readonly string[];
}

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
  | { readonly kind: "supportAllocation"; readonly input: unknown }
  | { readonly kind: "intangibleAsset"; readonly input: unknown }
  | { readonly kind: "jointProducts"; readonly input: unknown }
  | { readonly kind: "earningsPerShare"; readonly input: unknown }
  | { readonly kind: "cashBudget"; readonly input: unknown }
  | { readonly kind: "provisions"; readonly input: unknown }
  | { readonly kind: "economicOrderQuantity"; readonly input: unknown }
  | { readonly kind: "borrowingCosts"; readonly input: unknown }
  | { readonly kind: "highLow"; readonly input: unknown }
  | { readonly kind: "salesMix"; readonly input: unknown }
  | { readonly kind: "governmentGrant"; readonly input: unknown }
  | { readonly kind: "investmentProperty"; readonly input: unknown }
  | LedgerAccountScope
  | { readonly kind: "businessEvent"; readonly eventId: string }
  | FxRateScope
  | ChartAccountScope
  | DimensionConfigScope
  | TradeConfigScope
  | CashForecastScope
  | { readonly kind: "assetGroupImpairment"; readonly input: unknown }
  | BankStatementInterpretScope
  | { readonly kind: "costOfCapital"; readonly input: unknown }
  | DeferralScheduleInterpretScope
  | { readonly kind: "economicValueAdded"; readonly input: unknown }
  | { readonly kind: "shareBasedPayment"; readonly input: unknown }
  | { readonly kind: "debtRestructuring"; readonly input: unknown }
  | { readonly kind: "creditPolicy"; readonly input: unknown }
  | { readonly kind: "optimalCashBalance"; readonly input: unknown }
  | { readonly kind: "nonmonetaryExchange"; readonly input: unknown }
  | { readonly kind: "fxStatementTranslation"; readonly input: unknown }
  | { readonly kind: "heldForSale"; readonly input: unknown }
  | { readonly kind: "financialLeverage"; readonly input: unknown }
  | { readonly kind: "subsequentEvents"; readonly input: unknown }
  | { readonly kind: "errorCorrection"; readonly input: unknown }
  | { readonly kind: "dividendPolicy"; readonly input: unknown }
  | { readonly kind: "accountingPolicyChange"; readonly input: unknown }
  | { readonly kind: "fundingNeedForecast"; readonly input: unknown }
  | { readonly kind: "bondValuation"; readonly input: unknown }
  | { readonly kind: "stockValuation"; readonly input: unknown }
  | { readonly kind: "enterpriseValuation"; readonly input: unknown }
  | { readonly kind: "productPricing"; readonly input: unknown }
  | { readonly kind: "lessorLease"; readonly input: unknown }
  | { readonly kind: "leaseOrBuy"; readonly input: unknown }
  | { readonly kind: "optionValuation"; readonly input: unknown }
  | { readonly kind: "businessCombination"; readonly input: unknown }
  | { readonly kind: "sustainableGrowth"; readonly input: unknown }
  | { readonly kind: "shortTermFinancing"; readonly input: unknown }
  | { readonly kind: "fairValueMeasurement"; readonly input: unknown }
  | { readonly kind: "portfolioRisk"; readonly input: unknown }
  | { readonly kind: "definedBenefitPlan"; readonly input: unknown }
  | { readonly kind: "convertibleBond"; readonly input: unknown }
  | { readonly kind: "equityMethodTransition"; readonly input: unknown }
  | { readonly kind: "projectSensitivity"; readonly input: unknown }
  | { readonly kind: "saleLeaseback"; readonly input: unknown }
  | { readonly kind: "managerialStatementAnalysis"; readonly input: unknown }
  | { readonly kind: "variableConsideration"; readonly input: unknown }
  | { readonly kind: "workingCapitalFinancing"; readonly input: unknown }
  | { readonly kind: "customerLoyaltyPoints"; readonly input: unknown }
  | { readonly kind: "safetyStock"; readonly input: unknown }
  | { readonly kind: "salesWithRightOfReturn"; readonly input: unknown }
  | { readonly kind: "gradualSupply"; readonly input: unknown }
  | { readonly kind: "contractCosts"; readonly input: unknown }
  | { readonly kind: "unequalLifeProjects"; readonly input: unknown }
  | { readonly kind: "significantFinancing"; readonly input: unknown }
  | { readonly kind: "capitalStructure"; readonly input: unknown };
