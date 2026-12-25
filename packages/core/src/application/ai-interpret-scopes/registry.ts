import type { CostingPostingScope } from "../costing-posting-repository.ts";
import type {
  AiInterpretContext,
  AiInterpretRequest,
  AiInterpretScope,
  InterpretClock,
  InterpretReaders,
} from "./index.ts";
import { CAPITAL_BUDGET_MAX_YEARS } from "../management-accounting/capital-budgeting.ts";
import { acceptsCvp, readCvpContext } from "./cvp.ts";
import { acceptsInsight, readInsightContext } from "./insight.ts";
import { readBudgetContext } from "./budget.ts";
import { readScenarioContext, scenarioSample } from "./scenario.ts";
import { acceptsSegment, readSegmentContext } from "./segment.ts";
import { readStatementsContext } from "./statements.ts";
import { acceptsVariance, readVarianceContext } from "./variance.ts";
import { acceptsAgeing, readAgeingContext } from "./ageing.ts";
import { readReconciliationContext } from "./reconciliation.ts";
import { acceptsTradeItem, readTradeItemContext } from "./trade-item.ts";
import { readCloseContext } from "./close.ts";
import { readTaxStatementContext, TAX_STATEMENT_MAX_ACCOUNTS } from "./tax-statement.ts";
import { acceptsFxRevaluation, readFxRevaluationContext } from "./fx-revaluation.ts";
import {
  acceptsFlexibleBudget,
  flexibleBudgetClaimsInstruction,
  readFlexibleBudgetContext,
} from "./flexible-budget.ts";
import { flexibleBudgetClaims } from "../management-accounting/flexible-budget.ts";
import {
  acceptsCapitalBudget,
  capitalBudgetClaimsInstruction,
  readCapitalBudgetContext,
} from "./capital-budget.ts";
import { capitalBudgetClaims } from "../management-accounting/capital-budgeting.ts";
import {
  acceptsActivityCosting,
  activityCostingRefusal,
  activityCostingRows,
  readActivityCostingContext,
} from "./activity-costing.ts";
import { ACTIVITY_COSTING_MAX_ROWS } from "../management-accounting/activity-costing.ts";
import { BANK_RECONCILIATION_MAX_ITEMS } from "@erp/core/contracts/bank-reconciliation";
import {
  acceptsBankReconciliation,
  bankReconciliationRows,
  readBankReconciliationContext,
} from "./bank-reconciliation.ts";
import { processCostingScope } from "./process-costing.ts";
import { badDebtAllowanceScope } from "./bad-debt-allowance.ts";
import { specialOrderScope } from "./special-order.ts";
import { inventoryCostingScope } from "./inventory-costing.ts";
import { makeOrBuyScope } from "./make-or-buy.ts";
import { inventoryWriteDownScope } from "./inventory-write-down.ts";
import { journalEntryScope } from "./journal-entry.ts";
import { inventoryItemScope } from "./inventory-item.ts";
import { tradeOrderScope } from "./trade-order.ts";
import { keepOrDropScope } from "./keep-or-drop.ts";
import { productMixScope } from "./product-mix.ts";
import { profitAppropriationScope } from "./profit-appropriation.ts";
import { investmentCenterScope } from "./investment-center.ts";
import { tradeQuoteScope } from "./trade-quote.ts";
import { transferPricingScope } from "./transfer-pricing.ts";
import { tradeInvoiceListScope } from "./trade-invoice-list.ts";
import { tradeOrderListScope } from "./trade-order-list.ts";
import { tradeQuoteListScope } from "./trade-quote-list.ts";
import { deferredTaxScope } from "./deferred-tax.ts";
import { tradeInvoiceScope } from "./trade-invoice.ts";
import { jobCostingScope } from "./job-costing.ts";
import { equityMethodScope } from "./equity-method.ts";
import { consolidationEliminationScope } from "./consolidation-elimination.ts";
import { leaseLiabilityScope } from "./lease-liability.ts";
import { costingPostingScope } from "./costing-posting.ts";
import { debtInvestmentScope } from "./debt-investment.ts";
import { fvociDebtScope } from "./fvoci-debt.ts";
import { fairValueInvestmentScope } from "./fair-value-investment.ts";
import { costingRunScope } from "./costing-run.ts";
import { tradeSettlementScope } from "./trade-settlement.ts";
import { expectedCreditLossScope } from "./expected-credit-loss.ts";
import { bondPayableScope } from "./bond-payable.ts";
import { tradeActionScope } from "./trade-action.ts";
import { fixedAssetDepreciationScope } from "./fixed-asset-depreciation.ts";
import { variableCostingScope } from "./variable-costing.ts";
import { revenueRecognitionScope } from "./revenue-recognition.ts";
import { supportAllocationScope } from "./support-allocation.ts";
import { intangibleAssetScope } from "./intangible-asset.ts";
import { jointProductsScope } from "./joint-products.ts";
import { earningsPerShareScope } from "./earnings-per-share.ts";
import { cashBudgetScope } from "./cash-budget.ts";
import { provisionsScope } from "./provisions.ts";
import { economicOrderQuantityScope } from "./economic-order-quantity.ts";
import { borrowingCostsScope } from "./borrowing-costs.ts";
import { highLowScope } from "./high-low.ts";
import { salesMixScope } from "./sales-mix.ts";
import { governmentGrantScope } from "./government-grant.ts";
import { investmentPropertyScope } from "./investment-property.ts";
import { ledgerAccountScope } from "./ledger-account.ts";
import { businessEventScope } from "./business-event.ts";
import { fxRateScope } from "./fx-rate.ts";
import { chartAccountScope } from "./chart-account.ts";
import { dimensionConfigScope } from "./dimension-config.ts";
import { tradeConfigScope } from "./trade-config.ts";
import { cashForecastScope } from "./cash-forecast.ts";
import { assetGroupImpairmentScope } from "./asset-group-impairment.ts";
import { bankStatementScope } from "./bank-statement.ts";
import { costOfCapitalScope } from "./cost-of-capital.ts";
import { deferralScheduleScope } from "./deferral-schedule.ts";
import { economicValueAddedScope } from "./economic-value-added.ts";
import { shareBasedPaymentScope } from "./share-based-payment.ts";
import { debtRestructuringScope } from "./debt-restructuring.ts";
import { creditPolicyScope } from "./credit-policy.ts";
import { optimalCashBalanceScope } from "./optimal-cash-balance.ts";
import { nonmonetaryExchangeScope } from "./nonmonetary-exchange.ts";
import { fxStatementTranslationScope } from "./fx-statement-translation.ts";
import { heldForSaleScope } from "./held-for-sale.ts";
import { financialLeverageScope } from "./financial-leverage.ts";
import { subsequentEventsScope } from "./subsequent-events.ts";
import { errorCorrectionScope } from "./error-correction.ts";
import { dividendPolicyScope } from "./dividend-policy.ts";
import { accountingPolicyChangeScope } from "./accounting-policy-change.ts";
import { fundingNeedForecastScope } from "./funding-need-forecast.ts";
import { bondValuationScope } from "./bond-valuation.ts";
import { enterpriseValuationScope } from "./enterprise-valuation.ts";
import { productPricingScope } from "./product-pricing.ts";
import { lessorLeaseScope } from "./lessor-lease.ts";
import { leaseOrBuyScope } from "./lease-or-buy.ts";
import { optionValuationScope } from "./option-valuation.ts";
import { businessCombinationScope } from "./business-combination.ts";
import { sustainableGrowthScope } from "./sustainable-growth.ts";
import { shortTermFinancingScope } from "./short-term-financing.ts";
import { fairValueMeasurementScope } from "./fair-value-measurement.ts";
import { portfolioRiskScope } from "./portfolio-risk.ts";
import { definedBenefitPlanScope } from "./defined-benefit-plan.ts";
import { convertibleBondScope } from "./convertible-bond.ts";
import { equityMethodTransitionScope } from "./equity-method-transition.ts";
import { projectSensitivityScope } from "./project-sensitivity.ts";
import { saleLeasebackScope } from "./sale-leaseback.ts";
import { managerialStatementAnalysisScope } from "./managerial-statement-analysis.ts";
import { variableConsiderationScope } from "./variable-consideration.ts";
import { workingCapitalFinancingScope } from "./working-capital-financing.ts";
import { customerLoyaltyPointsScope } from "./customer-loyalty-points.ts";
import { safetyStockScope } from "./safety-stock.ts";
import { salesWithRightOfReturnScope } from "./sales-with-right-of-return.ts";
import { gradualSupplyScope } from "./gradual-supply.ts";
import { contractCostsScope } from "./contract-costs.ts";
import { unequalLifeProjectsScope } from "./unequal-life-projects.ts";
import { significantFinancingScope } from "./significant-financing.ts";
import { capitalStructureScope } from "./capital-structure.ts";
import { stockValuationScope } from "./stock-valuation.ts";

// SPLIT-S44 (D977): the scope registry, moved out of index.ts.

export interface ScopeEntry {
  /** The scope's own fields are valid for this request (checked before any read). */
  accepts(input: AiInterpretRequest): boolean;
  /**
   * AI-17 (D1012): `clock` is the service's; only scopes that need the business day read it.
   * AI-23 (D1072): likewise `readers`, for scopes that run an application read on `repo`.
   */
  read(
    repo: CostingPostingScope,
    input: AiInterpretRequest,
    clock?: InterpretClock,
    readers?: InterpretReaders,
  ): Promise<AiInterpretContext>;
  /** The rows counted against the §2.1 row limit. */
  rows(context: AiInterpretContext): number;
  readonly maxRows: number;
  /** Problems found after the read that make the scope `invalid` without asking the model. */
  refusal?(context: AiInterpretContext): { path: string[]; code: string }[] | undefined;
  /**
   * FAMA-46 (D1135 ⑤, S60 rule 23): the claims this result supports, decided in one place and
   * sent after the fixed instruction, so the model is told only what the data allows.
   */
  claims?(context: AiInterpretContext): string;
}
const stages: readonly unknown[] = ["unadjusted", "adjusted", "postClosing"];
/** The registry of read-only context builders, keyed by `scope.kind`. */
export const interpretScopes: Record<AiInterpretScope["kind"], ScopeEntry> = {
  statements: {
    accepts: ({ scope }) => scope.kind === "statements" && stages.includes(scope.stage),
    read: readStatementsContext,
    rows: (context) => (context.scope === "statements" ? context.groups.length : 0),
    maxRows: 30,
  },
  scenario: {
    accepts: ({ scope, month }) =>
      scope.kind === "scenario" && scenarioSample(scope.sample)?.month === month,
    read: readScenarioContext,
    rows: (context) => (context.scope === "scenario" ? context.steps.length : 0),
    maxRows: 30,
  },
  cvp: { accepts: acceptsCvp, read: readCvpContext, rows: () => 1, maxRows: 1 },
  insight: { accepts: acceptsInsight, read: readInsightContext, rows: () => 1, maxRows: 1 },
  budget: {
    accepts: ({ scope }) => scope.kind === "budget",
    read: readBudgetContext,
    rows: (context) => (context.scope === "budget" ? context.rows.length : 0),
    maxRows: 200,
  },
  segment: {
    accepts: acceptsSegment,
    read: readSegmentContext,
    rows: (context) => (context.scope === "segment" ? context.columns.length : 0),
    maxRows: 50,
  },
  variance: { accepts: acceptsVariance, read: readVarianceContext, rows: () => 1, maxRows: 1 },
  // AI-06 (D864): over 10 currencies or 50 accounts is `invalid`; overdue items are cut to 10.
  ageing: {
    accepts: acceptsAgeing,
    read: readAgeingContext,
    rows: (context) => (context.scope === "ageing" ? context.currencies.length : 0),
    maxRows: 10,
  },
  reconciliation: {
    accepts: ({ scope }) => scope.kind === "reconciliation",
    read: readReconciliationContext,
    rows: (context) => (context.scope === "reconciliation" ? context.accounts.length : 0),
    maxRows: 50,
  },
  tradeItem: { accepts: acceptsTradeItem, read: readTradeItemContext, rows: () => 1, maxRows: 1 },
  // AI-09 (D867): at most the three blockers; the checklist never has more.
  close: {
    accepts: ({ scope }) => scope.kind === "close",
    read: readCloseContext,
    rows: (context) => (context.scope === "close" ? context.checklist.length : 0),
    maxRows: 3,
  },
  // AI-12 (D893, D894): over 50 tax accounts or 20 currencies is `invalid`, never cut.
  taxStatement: {
    accepts: ({ scope }) => scope.kind === "taxStatement",
    read: readTaxStatementContext,
    rows: (context) => (context.scope === "taxStatement" ? context.groups.length : 0),
    maxRows: TAX_STATEMENT_MAX_ACCOUNTS,
  },
  fxRevaluation: {
    accepts: acceptsFxRevaluation,
    read: readFxRevaluationContext,
    rows: (context) => (context.scope === "fxRevaluation" ? context.currencies.length : 0),
    maxRows: 20,
  },
  // FAMA-12 (D903): one calculation, never cut; the server recomputes it from the inputs.
  flexibleBudget: {
    accepts: acceptsFlexibleBudget,
    read: readFlexibleBudgetContext,
    rows: () => 1,
    maxRows: 1,
    // AUDIT-12 (D1161) MA5-2: why a variance is exactly zero, decided by the page's own rule.
    claims: (context) =>
      context.scope === "flexibleBudget" && context.result.status === "result"
        ? flexibleBudgetClaimsInstruction(flexibleBudgetClaims(context.inputs))
        : "",
  },
  // FAMA-13 (D904 ④): one row per year; 31 years is `invalid`, never cut (cutting moves the NPV).
  capitalBudget: {
    accepts: acceptsCapitalBudget,
    read: readCapitalBudgetContext,
    rows: (context) => (context.scope === "capitalBudget" ? context.inputs.cashFlows.length : 0),
    maxRows: CAPITAL_BUDGET_MAX_YEARS,
    // AUDIT-12 (D1161) MA6-1: the exact NPV sign at the rate, not the fixed instruction's guess.
    claims: (context) =>
      context.scope === "capitalBudget" && context.result.status === "result"
        ? capitalBudgetClaimsInstruction(
            capitalBudgetClaims(context.inputs, context.result),
            context.result.irr.status === "value",
          )
        : "",
  },
  // FAMA-15 (D923): 11–20 rows are `scope_too_large`; whole-table problems are refused (D933 ③).
  activityCosting: {
    accepts: acceptsActivityCosting,
    read: readActivityCostingContext,
    rows: activityCostingRows,
    maxRows: ACTIVITY_COSTING_MAX_ROWS,
    refusal: activityCostingRefusal,
  },
  // FAMA-16 (D935 ⑥): 11–20 items in any table are `scope_too_large`, never cut.
  bankReconciliation: {
    accepts: acceptsBankReconciliation,
    read: readBankReconciliationContext,
    rows: bankReconciliationRows,
    maxRows: BANK_RECONCILIATION_MAX_ITEMS,
  },
  processCosting: processCostingScope,
  badDebtAllowance: badDebtAllowanceScope,
  specialOrder: specialOrderScope,
  inventoryCosting: inventoryCostingScope,
  makeOrBuy: makeOrBuyScope,
  inventoryWriteDown: inventoryWriteDownScope,
  journalEntry: journalEntryScope,
  keepOrDrop: keepOrDropScope,
  productMix: productMixScope,
  profitAppropriation: profitAppropriationScope,
  inventoryItem: inventoryItemScope,
  investmentCenter: investmentCenterScope,
  tradeOrder: tradeOrderScope,
  tradeQuote: tradeQuoteScope,
  transferPricing: transferPricingScope,
  tradeInvoiceList: tradeInvoiceListScope,
  tradeOrderList: tradeOrderListScope,
  tradeQuoteList: tradeQuoteListScope,
  deferredTax: deferredTaxScope,
  tradeInvoice: tradeInvoiceScope,
  jobCosting: jobCostingScope,
  equityMethod: equityMethodScope,
  consolidationElimination: consolidationEliminationScope,
  leaseLiability: leaseLiabilityScope,
  costingPosting: costingPostingScope,
  debtInvestment: debtInvestmentScope,
  fvociDebt: fvociDebtScope,
  fairValueInvestment: fairValueInvestmentScope,
  costingRun: costingRunScope,
  tradeSettlement: tradeSettlementScope,
  expectedCreditLoss: expectedCreditLossScope,
  bondPayable: bondPayableScope,
  tradeAction: tradeActionScope,
  fixedAssetDepreciation: fixedAssetDepreciationScope,
  variableCosting: variableCostingScope,
  revenueRecognition: revenueRecognitionScope,
  supportAllocation: supportAllocationScope,
  intangibleAsset: intangibleAssetScope,
  jointProducts: jointProductsScope,
  earningsPerShare: earningsPerShareScope,
  cashBudget: cashBudgetScope,
  provisions: provisionsScope,
  economicOrderQuantity: economicOrderQuantityScope,
  borrowingCosts: borrowingCostsScope,
  highLow: highLowScope,
  salesMix: salesMixScope,
  governmentGrant: governmentGrantScope,
  investmentProperty: investmentPropertyScope,
  ledgerAccount: ledgerAccountScope,
  businessEvent: businessEventScope,
  fxRate: fxRateScope,
  chartAccount: chartAccountScope,
  dimensionConfig: dimensionConfigScope,
  tradeConfig: tradeConfigScope,
  cashForecast: cashForecastScope,
  assetGroupImpairment: assetGroupImpairmentScope,
  bankStatement: bankStatementScope,
  costOfCapital: costOfCapitalScope,
  deferralSchedule: deferralScheduleScope,
  economicValueAdded: economicValueAddedScope,
  shareBasedPayment: shareBasedPaymentScope,
  debtRestructuring: debtRestructuringScope,
  creditPolicy: creditPolicyScope,
  optimalCashBalance: optimalCashBalanceScope,
  nonmonetaryExchange: nonmonetaryExchangeScope,
  fxStatementTranslation: fxStatementTranslationScope,
  heldForSale: heldForSaleScope,
  financialLeverage: financialLeverageScope,
  subsequentEvents: subsequentEventsScope,
  errorCorrection: errorCorrectionScope,
  dividendPolicy: dividendPolicyScope,
  accountingPolicyChange: accountingPolicyChangeScope,
  fundingNeedForecast: fundingNeedForecastScope,
  bondValuation: bondValuationScope,
  stockValuation: stockValuationScope,
  enterpriseValuation: enterpriseValuationScope,
  productPricing: productPricingScope,
  lessorLease: lessorLeaseScope,
  leaseOrBuy: leaseOrBuyScope,
  optionValuation: optionValuationScope,
  businessCombination: businessCombinationScope,
  sustainableGrowth: sustainableGrowthScope,
  shortTermFinancing: shortTermFinancingScope,
  fairValueMeasurement: fairValueMeasurementScope,
  portfolioRisk: portfolioRiskScope,
  definedBenefitPlan: definedBenefitPlanScope,
  convertibleBond: convertibleBondScope,
  equityMethodTransition: equityMethodTransitionScope,
  projectSensitivity: projectSensitivityScope,
  saleLeaseback: saleLeasebackScope,
  managerialStatementAnalysis: managerialStatementAnalysisScope,
  variableConsideration: variableConsiderationScope,
  workingCapitalFinancing: workingCapitalFinancingScope,
  customerLoyaltyPoints: customerLoyaltyPointsScope,
  safetyStock: safetyStockScope,
  salesWithRightOfReturn: salesWithRightOfReturnScope,
  gradualSupply: gradualSupplyScope,
  contractCosts: contractCostsScope,
  unequalLifeProjects: unequalLifeProjectsScope,
  significantFinancing: significantFinancingScope,
  capitalStructure: capitalStructureScope,
};
