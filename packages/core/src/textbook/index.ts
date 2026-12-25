// FAMA teaching sample catalogue (D840, D841), server-only via `@erp/core/textbook`.
import type { Textbook } from "./types.ts";

export type * from "./types.ts";
export { fa1ServiceCycle } from "./fa1-service-cycle.ts";
export { ma1Cvp } from "./ma1-cvp.ts";
export { ma3Allocation } from "./ma3-allocation.ts";
export * from "./ma2-standard-cost.ts";

/** The six textbooks the samples map to (D840); coverage-only references are not listed. */
export const textbooks: readonly Textbook[] = [
  {
    id: "openstax-fa",
    title: "OpenStax Principles of Accounting, Volume 1: Financial Accounting",
    edition: "CC BY-NC-SA 4.0",
    area: "financial",
  },
  {
    id: "chuji-shiwu",
    title: "《初级会计实务》（全国会计专业技术资格考试辅导教材）",
    edition: "2025 年版",
    area: "financial",
  },
  {
    id: "cpa-kuaiji",
    title: "《会计》（注册会计师全国统一考试辅导教材）",
    edition: "2025 年版",
    area: "financial",
  },
  {
    id: "openstax-ma",
    title: "OpenStax Principles of Accounting, Volume 2: Managerial Accounting",
    edition: "CC BY-NC-SA 4.0",
    area: "managerial",
  },
  {
    id: "renda-guanli",
    title: "《管理会计学》（中国人民大学会计系列教材）",
    edition: "第 10 版",
    area: "managerial",
  },
  {
    id: "cpa-caiwu-chengben",
    title: "《财务成本管理》（注册会计师全国统一考试辅导教材）成本与管理会计部分",
    edition: "2025 年版",
    area: "managerial",
  },
];

export { fa2Merchandising } from "./fa2-merchandising.ts";
export { fa3CashFlow } from "./fa3-cash-flow.ts";
export { ma4Budget, type BudgetScenario } from "./ma4-budget.ts";
export * from "./figures.ts";
/** FAMA-09 (D880): all twelve samples, in the order of FAMA §2.1. */
export * from "./catalogue.ts";
export { fa4IndirectCashFlow } from "./fa4-indirect-cash-flow.ts";
export { ma5FlexibleBudget, type FlexibleBudgetScenario } from "./ma5-flexible-budget.ts";
export {
  ma6CapitalBudgeting,
  type CapitalBudgetingScenario,
} from "./ma6-capital-budgeting.ts";
export {
  fa5DupontFixture,
  fa5RatioAnalysis,
  type RatioAnalysisScenario,
  type RatioExpectation,
} from "./fa5-ratio-analysis.ts";
export {
  ma7ActivityCosting,
  ma7RoundingFixture,
  type ActivityCostingScenario,
} from "./ma7-activity-costing.ts";
export {
  fa6BankReconciliation,
  fa6Unbalanced,
  type BankReconciliationScenario,
} from "./fa6-bank-reconciliation.ts";
export {
  ma8NoUnitsCompleted,
  ma8OpeningNotCompleted,
  ma8ProcessCosting,
  ma8RoundingFixture,
  type ProcessCostingExpectation,
  type ProcessCostingScenario,
} from "./ma8-process-costing.ts";
export {
  fa7BadDebtAllowance,
  fa7Contrasts,
  fa7ShownLossSum,
  type BadDebtAllowanceExpectation,
  type BadDebtAllowanceScenario,
} from "./fa7-bad-debt-allowance.ts";
export {
  ma9Contrasts,
  ma9MinimumPriceLayers,
  ma9SpecialOrder,
  type SpecialOrderExpectation,
  type SpecialOrderScenario,
} from "./ma9-special-order.ts";
export {
  fa8Contrasts,
  fa8InventoryCosting,
  fa8OverIssue,
  type InventoryCostingExpectation,
  type InventoryCostingScenario,
} from "./fa8-inventory-costing.ts";
export {
  ma10Contrasts,
  ma10MakeOrBuy,
  ma10MaximumPriceLayers,
  type MakeOrBuyExpectation,
  type MakeOrBuyScenario,
} from "./ma10-make-or-buy.ts";
export { ma10Figures } from "./figures-ma10.ts";
export {
  fa9AllowanceAboveCost,
  fa9Contrasts,
  fa9InventoryWriteDown,
  fa9JournalPreview,
  type InventoryWriteDownExpectation,
  type InventoryWriteDownScenario,
} from "./fa9-inventory-write-down.ts";
export { fa9Figures } from "./figures-fa9.ts";
export {
  ma11Contrasts,
  ma11KeepOrDrop,
  type KeepOrDropExpectation,
  type KeepOrDropScenario,
} from "./ma11-keep-or-drop.ts";
export { ma11Figures } from "./figures-ma11.ts";
export { ma12Contrasts, ma12ProductMix } from "./ma12-product-mix.ts";
export type { ProductMixExpectation, ProductMixScenario } from "./product-mix-types.ts";
export { ma12Figures } from "./figures-ma12.ts";
export {
  fa10ProfitAppropriation,
  type ProfitAppropriationExpectation,
  type ProfitAppropriationScenario,
} from "./fa10-profit-appropriation.ts";
export { fa10Contrasts } from "./fa10-profit-appropriation-contrasts.ts";
export { fa10Figures } from "./figures-fa10.ts";
export { ma13Contrasts, ma13InvestmentCenter } from "./ma13-investment-center.ts";
export type {
  InvestmentCenterExpectation,
  InvestmentCenterScenario,
} from "./investment-center-types.ts";
export { ma13Figures } from "./figures-ma13.ts";
export { ma14Contrasts, ma14TransferPricing } from "./ma14-transfer-pricing.ts";
export type {
  TransferMethodExpectation,
  TransferPricingContrast,
  TransferPricingExpectation,
  TransferPricingSampleInputs,
  TransferPricingScenario,
} from "./transfer-pricing-types.ts";
export { ma14Figures } from "./figures-ma14.ts";
export { fa11DeferredTax } from "./fa11-deferred-tax.ts";
export { fa11Contrasts } from "./fa11-deferred-tax-contrasts.ts";
export type * from "./deferred-tax-types.ts";
export { fa11Figures } from "./figures-fa11.ts";
export { ma15JobCosting } from "./ma15-job-costing.ts";
export { ma15Contrasts } from "./ma15-job-costing-contrasts.ts";
export type * from "./job-costing-types.ts";
export { ma15Figures } from "./figures-ma15.ts";
export { fa12EquityMethod } from "./fa12-equity-method.ts";
export { fa12Contrasts, fa12OutOfRange, fa12Widest } from "./fa12-equity-method-contrasts.ts";
export type * from "./equity-method-types.ts";
export { fa12Figures } from "./figures-fa12.ts";
export { fa13ConsolidationElimination } from "./fa13-consolidation-elimination.ts";
export { fa13Contrasts } from "./fa13-consolidation-elimination-contrasts.ts";
export { fa13Refusals, fa13Widest } from "./fa13-consolidation-elimination-limits.ts";
export type * from "./consolidation-elimination-types.ts";
export { fa13Figures } from "./figures-fa13.ts";
export { fa14LeaseLiability } from "./fa14-lease-liability.ts";
export { fa14Contrasts, fa14Widest } from "./fa14-lease-liability-contrasts.ts";
export type * from "./lease-liability-types.ts";
export { fa14Figures } from "./figures-fa14.ts";
export { fa15DebtInvestment } from "./fa15-debt-investment.ts";
export { fa15Contrasts } from "./fa15-debt-investment-contrasts.ts";
export { fa15Refusals, fa15Widest } from "./fa15-debt-investment-limits.ts";
export type * from "./debt-investment-types.ts";
export { fa15Figures } from "./figures-fa15.ts";
export { fa16FvociDebt } from "./fa16-fvoci-debt.ts";
export { fa16Contrasts } from "./fa16-fvoci-debt-contrasts.ts";
export { fa16OtherBonds } from "./fa16-fvoci-debt-other-bonds.ts";
export { fa16Refusals, fa16Widest } from "./fa16-fvoci-debt-limits.ts";
export type * from "./fvoci-debt-types.ts";
export { fa16Figures } from "./figures-fa16.ts";
export { fa17FairValueInvestment } from "./fa17-fair-value-investment.ts";
export { fa17Contrasts } from "./fa17-fair-value-investment-contrasts.ts";
export { fa17Limits } from "./fa17-fair-value-investment-limits.ts";
export type * from "./fair-value-investment-types.ts";
export { fa17Figures } from "./figures-fa17.ts";
export type * from "./expected-credit-loss-types.ts";
export { fa18ExpectedCreditLoss } from "./fa18-expected-credit-loss.ts";
export { fa18Contrasts } from "./fa18-expected-credit-loss-contrasts.ts";
export { fa18Limits } from "./fa18-expected-credit-loss-limits.ts";
export { fa18Figures } from "./figures-fa18.ts";
export type * from "./bond-payable-types.ts";
export { fa19BondPayable, fa19Inputs } from "./fa19-bond-payable.ts";
export { fa19Contrasts } from "./fa19-bond-payable-contrasts.ts";
export {
  fa19LateConversion,
  fa19Limits,
  fa19Refusals,
  fa19Smallest,
} from "./fa19-bond-payable-limits.ts";
export { fa19Figures } from "./figures-fa19.ts";
export type * from "./fixed-asset-depreciation-types.ts";
export {
  fa20FixedAssetDepreciation,
  fa20Inputs,
  fa20With,
} from "./fa20-fixed-asset-depreciation.ts";
export {
  fa20Contrasts,
  fa20ResidualAtCost,
  fa20Widest,
} from "./fa20-fixed-asset-depreciation-contrasts.ts";
export { fa20Figures } from "./figures-fa20.ts";
export type * from "./variable-costing-types.ts";
export { ma16VariableCosting, ma16With } from "./ma16-variable-costing.ts";
export { ma16Contrasts, ma16Refusals } from "./ma16-variable-costing-contrasts.ts";
export { ma16Figures } from "./figures-ma16.ts";
export type * from "./revenue-recognition-types.ts";
export { fa21RevenueRecognition, fa21With } from "./fa21-revenue-recognition.ts";
export { fa21Contrasts } from "./fa21-revenue-recognition-contrasts.ts";
export { fa21Figures } from "./figures-fa21.ts";
export type * from "./support-allocation-types.ts";
export {
  echo as ma17Echo,
  ma17Inputs,
  ma17SupportAllocation,
  service as ma17Service,
} from "./ma17-support-allocation.ts";
export { ma17Contrasts, ma17FieldErrors } from "./ma17-support-allocation-contrasts.ts";
export { ma17Figures } from "./figures-ma17.ts";
export type * from "./intangible-asset-types.ts";
export { fa22Inputs, fa22IntangibleAsset } from "./fa22-intangible-asset.ts";
export {
  fa22Contrasts,
  fa22FieldErrors,
  fa22Largest,
} from "./fa22-intangible-asset-contrasts.ts";
export { fa22Figures } from "./figures-fa22.ts";
export type * from "./joint-products-types.ts";
export {
  decision as ma18Decision,
  echo as ma18Echo,
  ma18Inputs,
  ma18JointProducts,
  product as ma18Product,
} from "./ma18-joint-products.ts";
export { ma18Contrasts, ma18FieldErrors } from "./ma18-joint-products-contrasts.ts";
export { ma18Figures } from "./figures-ma18.ts";
export type * from "./earnings-per-share-types.ts";
export {
  fa23Bond,
  fa23EarningsPerShare,
  fa23Inputs,
  fa23Option,
} from "./fa23-earnings-per-share.ts";
export {
  fa23Contrasts,
  fa23FieldErrors,
  fa23Largest,
} from "./fa23-earnings-per-share-contrasts.ts";
export { fa23Figures } from "./figures-fa23.ts";
export type * from "./cash-budget-types.ts";
export { ma19CashBudget, ma19Inputs, withMa19 } from "./ma19-cash-budget.ts";
export { ma19Contrasts } from "./ma19-cash-budget-contrasts.ts";
export { ma19FieldErrors, ma19Limits } from "./ma19-cash-budget-limits.ts";
export { ma19Figures } from "./figures-ma19.ts";
export type * from "./provisions-types.ts";
export { fa24Inputs, fa24Outcomes, fa24Provisions } from "./fa24-provisions.ts";
export { fa24Contrasts, fa24FieldErrors } from "./fa24-provisions-contrasts.ts";
export { fa24Figures } from "./figures-fa24.ts";
export type * from "./economic-order-quantity-types.ts";
export {
  ma20EconomicOrderQuantity,
  ma20FieldErrors,
  ma20Inputs,
  ma20LeadTooLong,
  withMa20,
} from "./ma20-economic-order-quantity.ts";
export { ma20Contrasts } from "./ma20-economic-order-quantity-contrasts.ts";
export { ma20Figures } from "./figures-ma20.ts";
export type * from "./borrowing-costs-types.ts";
export { fa25BorrowingCosts, fa25Claims, fa25General, fa25Inputs } from "./fa25-borrowing-costs.ts";
export { fa25Contrasts } from "./fa25-borrowing-costs-contrasts.ts";
export { fa25FieldErrors } from "./fa25-borrowing-costs-field-errors.ts";
export { fa25Figures } from "./figures-fa25.ts";
export type * from "./high-low-types.ts";
export {
  ma21FieldErrors,
  ma21HighLow,
  ma21Inputs,
  ma21Rows,
  ma21Tie,
  withMa21Cell,
} from "./ma21-high-low.ts";
export { ma21Contrasts } from "./ma21-high-low-contrasts.ts";
export { ma21Figures } from "./figures-ma21.ts";
export type * from "./sales-mix-types.ts";
export {
  ma22FieldErrors,
  ma22Inputs,
  ma22OneProduct,
  ma22Products,
  ma22SalesMix,
  ma22SevenProducts,
  withMa22Product,
} from "./ma22-sales-mix.ts";
export { ma22Contrasts } from "./ma22-sales-mix-contrasts.ts";
export { ma22Figures } from "./figures-ma22.ts";
export type * from "./government-grant-types.ts";
export {
  fa26Columns,
  fa26FieldErrors,
  fa26GovernmentGrant,
  fa26Inputs,
  withFa26,
} from "./fa26-government-grant.ts";
export { fa26Contrasts } from "./fa26-government-grant-contrasts.ts";
export { fa26Figures } from "./figures-fa26.ts";
export type * from "./investment-property-types.ts";
export {
  fa27Expectation,
  fa27FieldErrors,
  fa27Inputs,
  fa27InvestmentProperty,
  fa27Loss,
  fa27NoLoss,
  withFa27,
} from "./fa27-investment-property.ts";
export { fa27Contrasts } from "./fa27-investment-property-contrasts.ts";
export { fa27Figures } from "./figures-fa27.ts";
export type * from "./asset-group-impairment-types.ts";
export {
  fa28Asset,
  fa28AssetGroupImpairment,
  fa28Expectation,
  fa28FieldErrors,
  fa28Inputs,
  withFa28,
} from "./fa28-asset-group-impairment.ts";
export { fa28Contrasts } from "./fa28-asset-group-impairment-contrasts.ts";
export { fa28Figures } from "./figures-fa28.ts";
export type * from "./cost-of-capital-types.ts";
export {
  ma23CostOfCapital,
  ma23FieldErrors,
  ma23Inputs,
  withMa23,
  withMa23Expected,
} from "./ma23-cost-of-capital.ts";
export { ma23Contrasts } from "./ma23-cost-of-capital-contrasts.ts";
export { ma23Figures } from "./figures-ma23.ts";
export type * from "./economic-value-added-types.ts";
export {
  ma24EconomicValueAdded,
  ma24FieldErrors,
  ma24Inputs,
  withMa24,
  withMa24Expected,
} from "./ma24-economic-value-added.ts";
export { ma24Contrasts } from "./ma24-economic-value-added-contrasts.ts";
export { ma24Figures } from "./figures-ma24.ts";
export type * from "./credit-policy-types.ts";
export {
  ma25Column,
  ma25CreditPolicy,
  ma25FieldErrors,
  ma25Inputs,
  withMa25,
} from "./ma25-credit-policy.ts";
export { ma25Contrasts } from "./ma25-credit-policy-contrasts.ts";
export { ma25Figures } from "./figures-ma25.ts";
export type * from "./optimal-cash-balance-types.ts";
export {
  ma26Column,
  ma26FieldErrors,
  ma26Inputs,
  ma26OptimalCashBalance,
  withMa26,
} from "./ma26-optimal-cash-balance.ts";
export { ma26Contrasts } from "./ma26-optimal-cash-balance-contrasts.ts";
export { ma26Figures } from "./figures-ma26.ts";
export type * from "./financial-leverage-types.ts";
export {
  type Ma27Change,
  type Ma27Rows,
  ma27Expectation,
  ma27FieldErrors,
  ma27FinancialLeverage,
  ma27Inputs,
  ma27RuleBreaks,
  withMa27,
} from "./ma27-financial-leverage.ts";
export { ma27Contrasts } from "./ma27-financial-leverage-contrasts.ts";
export { ma27Edges } from "./ma27-financial-leverage-edges.ts";
export { ma27Figures } from "./figures-ma27.ts";
export type * from "./dividend-policy-types.ts";
export {
  type Ma28Change,
  type Ma28Figures,
  ma28DividendPolicy,
  ma28Expectation,
  ma28FieldErrors,
  ma28Inputs,
  withMa28,
} from "./ma28-dividend-policy.ts";
export { ma28Contrasts } from "./ma28-dividend-policy-contrasts.ts";
export { ma28Figures } from "./figures-ma28.ts";
export type * from "./funding-need-forecast-types.ts";
export {
  type Ma29Change,
  type Ma29Claims,
  type Ma29Figures,
  ma29Expectation,
  ma29FieldErrors,
  ma29FundingNeedForecast,
  ma29Inputs,
  ma29RuleBreaks,
  withMa29,
} from "./ma29-funding-need-forecast.ts";
export { ma29Contrasts } from "./ma29-funding-need-forecast-contrasts.ts";
export { ma29Figures } from "./figures-ma29.ts";
export type * from "./bond-valuation-types.ts";
export {
  type Ma30Change,
  type Ma30Claims,
  type Ma30Figures,
  ma30BondValuation,
  ma30Expectation,
  ma30FieldErrors,
  ma30Inputs,
  withMa30,
} from "./ma30-bond-valuation.ts";
export { ma30Contrasts } from "./ma30-bond-valuation-contrasts.ts";
export { ma30Figures } from "./figures-ma30.ts";
export type * from "./stock-valuation-types.ts";
export {
  type Ma31Change,
  type Ma31Claims,
  type Ma31Figures,
  ma31Expectation,
  ma31FieldErrors,
  ma31Inputs,
  ma31RuleBreaks,
  ma31StockValuation,
  withMa31,
} from "./ma31-stock-valuation.ts";
export { ma31Contrasts } from "./ma31-stock-valuation-contrasts.ts";
export { ma31Figures } from "./figures-ma31.ts";
export type * from "./enterprise-valuation-types.ts";
export {
  type Ma32Change,
  type Ma32Claims,
  type Ma32Figures,
  ma32EnterpriseValuation,
  ma32EntityFigures,
  ma32Expectation,
  ma32FieldErrors,
  ma32Inputs,
  ma32RuleBreaks,
  withMa32,
} from "./ma32-enterprise-valuation.ts";
export { ma32Contrasts } from "./ma32-enterprise-valuation-contrasts.ts";
export { ma32Figures } from "./figures-ma32.ts";
export type * from "./product-pricing-types.ts";
export {
  type Ma33Change,
  type Ma33Claims,
  type Ma33Figures,
  ma33Contrast,
  ma33Expectation,
  ma33FieldErrors,
  ma33Inputs,
  ma33ProductPricing,
  withMa33,
} from "./ma33-product-pricing.ts";
export { ma33Contrasts } from "./ma33-product-pricing-contrasts.ts";
export { ma33Figures } from "./figures-ma33.ts";
export type * from "./lease-or-buy-types.ts";
export {
  type Ma34Change,
  type Ma34Claims,
  type Ma34Factors,
  type Ma34Figures,
  ma34Contrast,
  ma34Expectation,
  ma34Factors,
  ma34FieldErrors,
  ma34Inputs,
  ma34LeaseOrBuy,
  ma34RuleBreaks,
  withMa34,
} from "./ma34-lease-or-buy.ts";
export { ma34Contrasts } from "./ma34-lease-or-buy-contrasts.ts";
export { ma34Figures } from "./figures-ma34.ts";
export type * from "./option-valuation-types.ts";
export {
  type Ma35Amounts,
  type Ma35Change,
  type Ma35Claims,
  type Ma35Ratios,
  ma35Contrast,
  ma35Expectation,
  ma35FieldErrors,
  ma35Inputs,
  ma35OptionValuation,
  ma35RuleBreaks,
  withMa35,
} from "./ma35-option-valuation.ts";
export { ma35Contrasts } from "./ma35-option-valuation-contrasts.ts";
export { ma35Figures } from "./figures-ma35.ts";
export type * from "./sustainable-growth-types.ts";
export {
  type Ma36Change,
  type Ma36Rates,
  ma36Contrast,
  ma36Expectation,
  ma36FieldErrors,
  ma36Inputs,
  ma36RuleBreaks,
  ma36SustainableGrowth,
  withMa36,
} from "./ma36-sustainable-growth.ts";
export { ma36Contrasts } from "./ma36-sustainable-growth-contrasts.ts";
export { ma36Figures } from "./figures-ma36.ts";
export type * from "./short-term-financing-types.ts";
export {
  type Ma37Change,
  type Ma37Rates,
  ma37Contrast,
  ma37Expectation,
  ma37FieldErrors,
  ma37Inputs,
  ma37RuleBreaks,
  ma37ShortTermFinancing,
  withMa37,
} from "./ma37-short-term-financing.ts";
export { ma37Contrasts } from "./ma37-short-term-financing-contrasts.ts";
export { ma37Figures } from "./figures-ma37.ts";
export type * from "./portfolio-risk-types.ts";
export {
  type Ma38Change,
  type Ma38Figures,
  ma38Contrast,
  ma38Expectation,
  ma38FieldErrors,
  ma38Inputs,
  ma38PortfolioRisk,
  withMa38,
} from "./ma38-portfolio-risk.ts";
export { ma38Contrasts } from "./ma38-portfolio-risk-contrasts.ts";
export { ma38Figures } from "./figures-ma38.ts";
export type * from "./convertible-bond-types.ts";
export {
  type Ma39Change,
  type Ma39Figures,
  ma39ConvertibleBond,
  ma39Contrast,
  ma39Expectation,
  ma39FieldErrors,
  ma39Inputs,
  ma39RuleBreaks,
  withMa39,
} from "./ma39-convertible-bond.ts";
export { ma39Contrasts } from "./ma39-convertible-bond-contrasts.ts";
export { ma39Figures } from "./figures-ma39.ts";
export type * from "./project-sensitivity-types.ts";
export {
  type Ma40Change,
  type Ma40Coefficients,
  type Ma40Summary,
  hInputs as ma40HInputs,
  kInputs as ma40KInputs,
  ma40Claims,
  ma40Contrast,
  ma40Expectation,
  ma40FieldErrors,
  ma40Inputs,
  ma40ProjectSensitivity,
  ma40RuleBreaks,
  withMa40,
} from "./ma40-project-sensitivity.ts";
export { ma40Contrasts } from "./ma40-project-sensitivity-contrasts.ts";
export { ma40Figures } from "./figures-ma40.ts";
export type * from "./managerial-statement-analysis-types.ts";
export {
  type Ma41Change,
  type Ma41Effects,
  type Ma41Steps,
  type Ma41Year,
  ma41Claims,
  ma41Contrast,
  ma41Expectation,
  ma41FieldErrors,
  ma41Inputs,
  ma41ManagerialStatementAnalysis,
  ma41PriorYear,
  ma41RuleBreaks,
  ma41Year,
  withMa41,
} from "./ma41-managerial-statement-analysis.ts";
export { ma41Contrasts } from "./ma41-managerial-statement-analysis-contrasts.ts";
export { ma41Figures } from "./figures-ma41.ts";
export type * from "./working-capital-financing-types.ts";
export {
  type Ma42Change,
  type Ma42Point,
  ma42Claims,
  ma42Contrast,
  ma42Expectation,
  ma42FieldErrors,
  ma42Inputs,
  ma42Point,
  ma42RuleBreaks,
  ma42WorkingCapitalFinancing,
  withMa42,
} from "./ma42-working-capital-financing.ts";
export { ma42Contrasts } from "./ma42-working-capital-financing-contrasts.ts";
export { ma42Figures } from "./figures-ma42.ts";
export type * from "./safety-stock-types.ts";
export {
  type Ma43Change,
  type Ma43Option,
  ma43Claims,
  ma43Contrast,
  ma43Distribution,
  ma43Expectation,
  ma43FieldErrors,
  ma43Inputs,
  ma43Option,
  ma43RuleBreaks,
  ma43SafetyStock,
  ma43Tied,
  withMa43,
} from "./ma43-safety-stock.ts";
export { ma43Contrasts } from "./ma43-safety-stock-contrasts.ts";
export { ma43Figures } from "./figures-ma43.ts";
export type * from "./gradual-supply-types.ts";
export {
  type Ma44Buy,
  type Ma44Change,
  type Ma44Make,
  ma44Buy,
  ma44Claims,
  ma44Contrast,
  ma44Expectation,
  ma44FieldErrors,
  ma44GradualSupply,
  ma44Inputs,
  ma44Make,
  ma44RuleBreaks,
  ma44SampleBuy,
  withMa44,
} from "./ma44-gradual-supply.ts";
export { ma44Contrasts } from "./ma44-gradual-supply-contrasts.ts";
export { ma44Figures } from "./figures-ma44.ts";
export type * from "./unequal-life-projects-types.ts";
export {
  type Ma45Change,
  type Ma45Project,
  ma45Claims,
  ma45Contrast,
  ma45Expectation,
  ma45FieldErrors,
  ma45Inputs,
  ma45Project,
  ma45RuleBreaks,
  ma45SampleA,
  ma45UnequalLifeProjects,
  withMa45,
} from "./ma45-unequal-life-projects.ts";
export { ma45Contrasts } from "./ma45-unequal-life-projects-contrasts.ts";
export { ma45Figures } from "./figures-ma45.ts";
export type * from "./capital-structure-types.ts";
export {
  type Ma46Change,
  type Ma46Plan,
  ma46AfterTaxEbit,
  ma46CapitalStructure,
  ma46Claims,
  ma46Contrast,
  ma46Expectation,
  ma46FieldErrors,
  ma46Inputs,
  ma46Plan,
  ma46RuleBreaks,
  ma46SamplePlans,
  withMa46,
} from "./ma46-capital-structure.ts";
export { ma46Contrasts } from "./ma46-capital-structure-contrasts.ts";
export { ma46Figures } from "./figures-ma46.ts";
export type * from "./share-based-payment-types.ts";
export {
  type Fa29ExerciseRow,
  type Fa29YearRow,
  fa29Expectation,
  fa29FieldErrors,
  fa29Inputs,
  fa29ShareBasedPayment,
  withFa29,
} from "./fa29-share-based-payment.ts";
export { fa29Contrasts } from "./fa29-share-based-payment-contrasts.ts";
export { fa29Figures } from "./figures-fa29.ts";
export type * from "./debt-restructuring-types.ts";
export {
  type Fa30CreditorRow,
  type Fa30DebtorRow,
  fa30DebtRestructuring,
  fa30Equity,
  fa30Expectation,
  fa30FieldErrors,
  fa30Inputs,
  withFa30,
} from "./fa30-debt-restructuring.ts";
export { fa30Contrasts, fa30Grid } from "./fa30-debt-restructuring-contrasts.ts";
export { fa30Figures } from "./figures-fa30.ts";
export type * from "./nonmonetary-exchange-types.ts";
export {
  type Fa31Change,
  type Fa31Row,
  fa31Expectation,
  fa31FieldErrors,
  fa31Inputs,
  fa31NonmonetaryExchange,
  withFa31,
} from "./fa31-nonmonetary-exchange.ts";
export { fa31Contrasts, fa31Grid, fa31RuleCases } from "./fa31-nonmonetary-exchange-contrasts.ts";
export { fa31Figures } from "./figures-fa31.ts";
export type * from "./fx-statement-translation-types.ts";
export {
  type Fa32Change,
  type Fa32Equity,
  type Fa32Translated,
  fa32Expectation,
  fa32FieldErrors,
  fa32FxStatementTranslation,
  fa32Inputs,
  withFa32,
} from "./fa32-fx-statement-translation.ts";
export { fa32Contrasts } from "./fa32-fx-statement-translation-contrasts.ts";
export { fa32Figures } from "./figures-fa32.ts";
export type * from "./held-for-sale-types.ts";
export {
  type Fa33Change,
  type Fa33Figures,
  fa33Expectation,
  fa33FieldErrors,
  fa33HeldForSale,
  fa33Inputs,
  fa33RuleBreaks,
  withFa33,
} from "./fa33-held-for-sale.ts";
export { fa33Contrasts } from "./fa33-held-for-sale-contrasts.ts";
export { fa33Figures } from "./figures-fa33.ts";
export type * from "./subsequent-events-types.ts";
export {
  type Fa34Change,
  type Fa34Figures,
  fa34Expectation,
  fa34FieldErrors,
  fa34Inputs,
  fa34SubsequentEvents,
  withFa34,
} from "./fa34-subsequent-events.ts";
export { fa34Contrasts } from "./fa34-subsequent-events-contrasts.ts";
export { fa34Figures } from "./figures-fa34.ts";
export type * from "./error-correction-types.ts";
export {
  type Fa35Change,
  type Fa35Figures,
  fa35Expectation,
  fa35FieldErrors,
  fa35Inputs,
  fa35ErrorCorrection,
  withFa35,
} from "./fa35-error-correction.ts";
export { fa35Contrasts } from "./fa35-error-correction-contrasts.ts";
export { fa35Figures } from "./figures-fa35.ts";
export type * from "./accounting-policy-change-types.ts";
export {
  type Fa36Change,
  type Fa36Figures,
  fa36Expectation,
  fa36FieldErrors,
  fa36Inputs,
  fa36AccountingPolicyChange,
  withFa36,
} from "./fa36-accounting-policy-change.ts";
export { fa36Contrasts } from "./fa36-accounting-policy-change-contrasts.ts";
export { fa36Figures } from "./figures-fa36.ts";
export type * from "./lessor-lease-types.ts";
export {
  type Fa38Change,
  type Fa38Claims,
  type Fa38Figures,
  fa38Contrast,
  fa38Expectation,
  fa38FieldErrors,
  fa38Inputs,
  fa38LessorLease,
  fa38Rows,
  fa38RuleBreaks,
  withFa38,
} from "./fa38-lessor-lease.ts";
export { fa38Contrasts } from "./fa38-lessor-lease-contrasts.ts";
export { fa38Figures } from "./figures-fa38.ts";
export type * from "./business-combination-types.ts";
export {
  type Fa39Change,
  type Fa39CommonFigures,
  type Fa39NonCommonFigures,
  fa39BusinessCombination,
  fa39Common,
  fa39Contrast,
  fa39Credit,
  fa39Debit,
  fa39FieldErrors,
  fa39Inputs,
  fa39NonCommon,
  withFa39,
} from "./fa39-business-combination.ts";
export { fa39Contrasts } from "./fa39-business-combination-contrasts.ts";
export { fa39Figures } from "./figures-fa39.ts";
export type * from "./fair-value-measurement-types.ts";
export {
  type Fa40Amounts,
  type Fa40Change,
  fa40Contrast,
  fa40Expectation,
  fa40FairValueMeasurement,
  fa40FieldErrors,
  fa40Inputs,
  fa40RuleBreaks,
  withFa40,
} from "./fa40-fair-value-measurement.ts";
export { fa40Contrasts } from "./fa40-fair-value-measurement-contrasts.ts";
export { fa40Figures } from "./figures-fa40.ts";
export type * from "./defined-benefit-plan-types.ts";
export {
  type Fa41Change,
  type Fa41NetLiability,
  type Fa41ProfitOrLoss,
  type Fa41Remeasurement,
  fa41Contrast,
  fa41DefinedBenefitPlan,
  fa41Expectation,
  fa41FieldErrors,
  fa41Inputs,
  fa41RuleBreaks,
  fa41SampleProfitOrLoss,
  withFa41,
} from "./fa41-defined-benefit-plan.ts";
export { fa41Contrasts } from "./fa41-defined-benefit-plan-contrasts.ts";
export { fa41Figures } from "./figures-fa41.ts";
export type * from "./equity-method-transition-types.ts";
export {
  type Fa42Adjustment,
  type Fa42Change,
  type Fa42Claims,
  type Fa42Disposal,
  type Fa42Earnings,
  type Fa42InitialCost,
  fa42Contrast,
  fa42EquityMethodTransition,
  fa42Expectation,
  fa42FieldErrors,
  fa42Inputs,
  fa42RuleBreaks,
  withFa42,
} from "./fa42-equity-method-transition.ts";
export { fa42Contrasts } from "./fa42-equity-method-transition-contrasts.ts";
export { fa42Figures } from "./figures-fa42.ts";
export type * from "./sale-leaseback-types.ts";
export {
  type Fa43Change,
  type Fa43Claims,
  type Fa43Entry,
  type Fa43Gain,
  type Fa43LeaseValue,
  fa43Contrast,
  fa43Expectation,
  fa43FieldErrors,
  fa43Inputs,
  fa43NotSale,
  fa43RuleBreaks,
  fa43SaleLeaseback,
  withFa43,
} from "./fa43-sale-leaseback.ts";
export { fa43Contrasts } from "./fa43-sale-leaseback-contrasts.ts";
export { fa43Figures } from "./figures-fa43.ts";
export type * from "./variable-consideration-types.ts";
export {
  type Fa44Change,
  type Fa44Claims,
  type Fa44Estimates,
  type Fa44Price,
  type Fa44Weighted,
  fa44Contrast,
  fa44Expectation,
  fa44FieldErrors,
  fa44Inputs,
  fa44MethodErrors,
  fa44RuleBreaks,
  fa44VariableConsideration,
  withFa44,
} from "./fa44-variable-consideration.ts";
export { fa44Contrasts } from "./fa44-variable-consideration-contrasts.ts";
export { fa44Figures } from "./figures-fa44.ts";
export type * from "./customer-loyalty-points-types.ts";
export {
  type Fa45Allocation,
  type Fa45Change,
  type Fa45Claims,
  type Fa45Revenue,
  type Fa45Standalone,
  fa45Allocation,
  fa45Contrast,
  fa45CustomerLoyaltyPoints,
  fa45Expectation,
  fa45FieldErrors,
  fa45Inputs,
  fa45RuleBreaks,
  fa45Standalone,
  withFa45,
} from "./fa45-customer-loyalty-points.ts";
export { fa45Contrasts } from "./fa45-customer-loyalty-points-contrasts.ts";
export { fa45Figures } from "./figures-fa45.ts";
export type * from "./sales-with-right-of-return-types.ts";
export {
  type Fa46Change,
  type Fa46Claims,
  type Fa46RefundTable,
  type Fa46RevenueTable,
  type Fa46Row,
  fa46AtSale,
  fa46Contrast,
  fa46Expectation,
  fa46FieldErrors,
  fa46Inputs,
  fa46LowerBalance,
  fa46RateDown,
  fa46RevenueAtSale,
  fa46RuleBreaks,
  fa46SalesWithRightOfReturn,
  withFa46,
} from "./fa46-sales-with-right-of-return.ts";
export { fa46Contrasts } from "./fa46-sales-with-right-of-return-contrasts.ts";
export { fa46Figures } from "./figures-fa46.ts";
export type * from "./contract-costs-types.ts";
export {
  type Fa47Change,
  type Fa47Claims,
  type Fa47CostTable,
  type Fa47Row,
  type Fa47TestTable,
  fa47Capitalised,
  fa47ContractCosts,
  fa47Contrast,
  fa47CostTable,
  fa47Expectation,
  fa47FieldErrors,
  fa47Inputs,
  fa47Monthly,
  fa47RuleBreaks,
  withFa47,
} from "./fa47-contract-costs.ts";
export { fa47Contrasts } from "./fa47-contract-costs-contrasts.ts";
export { fa47Figures } from "./figures-fa47.ts";
export type * from "./significant-financing-types.ts";
export {
  type Fa48Change,
  type Fa48Claims,
  type Fa48PriceTable,
  type Fa48Year,
  fa48Contrast,
  fa48Expectation,
  fa48FieldErrors,
  fa48Inputs,
  fa48Schedule,
  fa48SignificantFinancing,
  withFa48,
} from "./fa48-significant-financing.ts";
export { fa48Contrasts } from "./fa48-significant-financing-contrasts.ts";
export { fa48Figures } from "./figures-fa48.ts";
export { fa37EmployeeCompensation } from "./fa37-employee-compensation.ts";
