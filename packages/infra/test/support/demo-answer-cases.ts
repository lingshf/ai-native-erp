// The demo answer length guard's case table (D990), one table for the tests that read it:
// demo-ai-answer-limit.test.ts runs every case in four modes, and the claim-preserving search
// (AUDIT-13) starts from every case recomputed from its inputs. A new ✦ scope's cases go here.
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";
import { audit08AnswerCases } from "./demo-answer-cases-audit-08.ts";
import { calculatorAnswerCases } from "./demo-answer-cases-calculators.ts";
import { searchedOverrunAnswerCases } from "./demo-answer-cases-searched-overruns.ts";
import { inventoryAnswerCases } from "./demo-answer-cases-inventory.ts";
import { ledgerAnswerCases } from "./demo-answer-cases-ledger.ts";
import { tradeAnswerCases } from "./demo-answer-cases-trade.ts";
import { tradeOrderAnswerCases } from "./demo-answer-cases-trade-order.ts";
import { tradeQuoteAnswerCases } from "./demo-answer-cases-trade-quote.ts";
import { tradeInvoiceListAnswerCases } from "./demo-answer-cases-trade-invoice-list.ts";
import { tradeOrderListAnswerCases } from "./demo-answer-cases-trade-order-list.ts";
import { tradeQuoteListAnswerCases } from "./demo-answer-cases-trade-quote-list.ts";
import { tradeInvoiceAnswerCases } from "./demo-answer-cases-trade-invoice.ts";
import { equityMethodAnswerCases } from "./demo-answer-cases-equity-method.ts";
import { consolidationEliminationAnswerCases } from "./demo-answer-cases-consolidation-elimination.ts";
import { leaseLiabilityAnswerCases } from "./demo-answer-cases-lease-liability.ts";
import { costingPostingAnswerCases } from "./demo-answer-cases-costing-posting.ts";
import { debtInvestmentAnswerCases } from "./demo-answer-cases-debt-investment.ts";
import { fvociDebtAnswerCases } from "./demo-answer-cases-fvoci-debt.ts";
import { fairValueInvestmentAnswerCases } from "./demo-answer-cases-fair-value-investment.ts";
import { costingRunAnswerCases } from "./demo-answer-cases-costing-run.ts";
import { tradeSettlementAnswerCases } from "./demo-answer-cases-trade-settlement.ts";
import { tradeActionAnswerCases } from "./demo-answer-cases-trade-action.ts";
import { expectedCreditLossAnswerCases } from "./demo-answer-cases-expected-credit-loss.ts";
import { bondPayableAnswerCases } from "./demo-answer-cases-bond-payable.ts";
import { fixedAssetDepreciationAnswerCases } from "./demo-answer-cases-fixed-asset-depreciation.ts";
import { variableCostingAnswerCases } from "./demo-answer-cases-variable-costing.ts";
import { revenueRecognitionAnswerCases } from "./demo-answer-cases-revenue-recognition.ts";
import { supportAllocationAnswerCases } from "./demo-answer-cases-support-allocation.ts";
import { intangibleAssetAnswerCases } from "./demo-answer-cases-intangible-asset.ts";
import { jointProductsAnswerCases } from "./demo-answer-cases-joint-products.ts";
import { earningsPerShareAnswerCases } from "./demo-answer-cases-earnings-per-share.ts";
import { cashBudgetAnswerCases } from "./demo-answer-cases-cash-budget.ts";
import { provisionsAnswerCases } from "./demo-answer-cases-provisions.ts";
import { economicOrderQuantityAnswerCases } from "./demo-answer-cases-economic-order-quantity.ts";
import { borrowingCostsAnswerCases } from "./demo-answer-cases-borrowing-costs.ts";
import { highLowAnswerCases } from "./demo-answer-cases-high-low.ts";
import { salesMixAnswerCases } from "./demo-answer-cases-sales-mix.ts";
import { governmentGrantAnswerCases } from "./demo-answer-cases-government-grant.ts";
import { investmentPropertyAnswerCases } from "./demo-answer-cases-investment-property.ts";
import { assetGroupImpairmentAnswerCases } from "./demo-answer-cases-asset-group-impairment.ts";
import { costOfCapitalAnswerCases } from "./demo-answer-cases-cost-of-capital.ts";
import { economicValueAddedAnswerCases } from "./demo-answer-cases-economic-value-added.ts";
import { shareBasedPaymentAnswerCases } from "./demo-answer-cases-share-based-payment.ts";
import { debtRestructuringAnswerCases } from "./demo-answer-cases-debt-restructuring.ts";
import { creditPolicyAnswerCases } from "./demo-answer-cases-credit-policy.ts";
import { optimalCashBalanceAnswerCases } from "./demo-answer-cases-optimal-cash-balance.ts";
import { nonmonetaryExchangeAnswerCases } from "./demo-answer-cases-nonmonetary-exchange.ts";
import { fxStatementTranslationAnswerCases } from "./demo-answer-cases-fx-statement-translation.ts";
import { heldForSaleAnswerCases } from "./demo-answer-cases-held-for-sale.ts";
import { financialLeverageAnswerCases } from "./demo-answer-cases-financial-leverage.ts";
import { subsequentEventsAnswerCases } from "./demo-answer-cases-subsequent-events.ts";
import { errorCorrectionAnswerCases } from "./demo-answer-cases-error-correction.ts";
import { dividendPolicyAnswerCases } from "./demo-answer-cases-dividend-policy.ts";
import { accountingPolicyChangeAnswerCases } from "./demo-answer-cases-accounting-policy-change.ts";
import { fundingNeedForecastAnswerCases } from "./demo-answer-cases-funding-need-forecast.ts";
import { bondValuationAnswerCases } from "./demo-answer-cases-bond-valuation.ts";
import { enterpriseValuationAnswerCases } from "./demo-answer-cases-enterprise-valuation.ts";
import { productPricingAnswerCases } from "./demo-answer-cases-product-pricing.ts";
import { lessorLeaseAnswerCases } from "./demo-answer-cases-lessor-lease.ts";
import { leaseOrBuyAnswerCases } from "./demo-answer-cases-lease-or-buy.ts";
import { optionValuationAnswerCases } from "./demo-answer-cases-option-valuation.ts";
import { businessCombinationAnswerCases } from "./demo-answer-cases-business-combination.ts";
import { sustainableGrowthAnswerCases } from "./demo-answer-cases-sustainable-growth.ts";
import { shortTermFinancingAnswerCases } from "./demo-answer-cases-short-term-financing.ts";
import { fairValueMeasurementAnswerCases } from "./demo-answer-cases-fair-value-measurement.ts";
import { portfolioRiskAnswerCases } from "./demo-answer-cases-portfolio-risk.ts";
import { definedBenefitPlanAnswerCases } from "./demo-answer-cases-defined-benefit-plan.ts";
import { convertibleBondAnswerCases } from "./demo-answer-cases-convertible-bond.ts";
import { equityMethodTransitionAnswerCases } from "./demo-answer-cases-equity-method-transition.ts";
import { projectSensitivityAnswerCases } from "./demo-answer-cases-project-sensitivity.ts";
import { saleLeasebackAnswerCases } from "./demo-answer-cases-sale-leaseback.ts";
import { managerialStatementAnalysisAnswerCases } from "./demo-answer-cases-managerial-statement-analysis.ts";
import { variableConsiderationAnswerCases } from "./demo-answer-cases-variable-consideration.ts";
import { workingCapitalFinancingAnswerCases } from "./demo-answer-cases-working-capital-financing.ts";
import { customerLoyaltyPointsAnswerCases } from "./demo-answer-cases-customer-loyalty-points.ts";
import { safetyStockAnswerCases } from "./demo-answer-cases-safety-stock.ts";
import { salesWithRightOfReturnAnswerCases } from "./demo-answer-cases-sales-with-right-of-return.ts";
import { gradualSupplyAnswerCases } from "./demo-answer-cases-gradual-supply.ts";
import { contractCostsAnswerCases } from "./demo-answer-cases-contract-costs.ts";
import { unequalLifeProjectsAnswerCases } from "./demo-answer-cases-unequal-life-projects.ts";
import { significantFinancingAnswerCases } from "./demo-answer-cases-significant-financing.ts";
import { capitalStructureAnswerCases } from "./demo-answer-cases-capital-structure.ts";
import { stockValuationAnswerCases } from "./demo-answer-cases-stock-valuation.ts";
import { ledgerAccountAnswerCases } from "./demo-answer-cases-ledger-account.ts";
import { businessEventAnswerCases } from "./demo-answer-cases-business-event.ts";
import { fxRateAnswerCases } from "./demo-answer-cases-fx-rate.ts";
import { chartAccountAnswerCases } from "./demo-answer-cases-chart-account.ts";
import { dimensionConfigAnswerCases } from "./demo-answer-cases-dimension-config.ts";
import { tradeConfigAnswerCases } from "./demo-answer-cases-trade-config.ts";
import { cashForecastAnswerCases } from "./demo-answer-cases-cash-forecast.ts";
import { bankStatementAnswerCases } from "./demo-answer-cases-bank-statement.ts";
import { deferralScheduleAnswerCases } from "./demo-answer-cases-deferral-schedule.ts";

// The interpret service rejects an answer over `aiInterpretLimits.answer` characters as unusable
// (ai-interpret.ts), so every scope's demo answer must fit in both languages, with and without the
// accounting principles teaching mode appends: the v0.31.0 dry run's FA-8 en answer did not.
// AI-LEN-01 (D990) extends the guard from the calculator scopes to all of them, each with its
// samples and the widest context its reader can build.
export const demoAnswerCases: readonly AnswerCase[] = [
  ...calculatorAnswerCases,
  ...searchedOverrunAnswerCases,
  ...audit08AnswerCases,
  ...ledgerAnswerCases,
  ...tradeAnswerCases,
  ...inventoryAnswerCases,
  ...tradeOrderAnswerCases,
  ...tradeQuoteAnswerCases,
  ...tradeInvoiceListAnswerCases,
  ...tradeOrderListAnswerCases,
  ...tradeQuoteListAnswerCases,
  ...tradeInvoiceAnswerCases,
  ...equityMethodAnswerCases,
  ...consolidationEliminationAnswerCases,
  ...leaseLiabilityAnswerCases,
  ...costingPostingAnswerCases,
  ...debtInvestmentAnswerCases,
  ...fvociDebtAnswerCases,
  ...fairValueInvestmentAnswerCases,
  ...costingRunAnswerCases,
  ...tradeSettlementAnswerCases,
  ...expectedCreditLossAnswerCases,
  ...bondPayableAnswerCases,
  ...tradeActionAnswerCases,
  ...fixedAssetDepreciationAnswerCases,
  ...variableCostingAnswerCases,
  ...revenueRecognitionAnswerCases,
  ...supportAllocationAnswerCases,
  ...intangibleAssetAnswerCases,
  ...jointProductsAnswerCases,
  ...earningsPerShareAnswerCases,
  ...cashBudgetAnswerCases,
  ...provisionsAnswerCases,
  ...economicOrderQuantityAnswerCases,
  ...borrowingCostsAnswerCases,
  ...highLowAnswerCases,
  ...salesMixAnswerCases,
  ...governmentGrantAnswerCases,
  ...investmentPropertyAnswerCases,
  ...assetGroupImpairmentAnswerCases,
  ...costOfCapitalAnswerCases,
  ...economicValueAddedAnswerCases,
  ...shareBasedPaymentAnswerCases,
  ...debtRestructuringAnswerCases,
  ...creditPolicyAnswerCases,
  ...optimalCashBalanceAnswerCases,
  ...nonmonetaryExchangeAnswerCases,
  ...fxStatementTranslationAnswerCases,
  ...heldForSaleAnswerCases,
  ...financialLeverageAnswerCases,
  ...subsequentEventsAnswerCases,
  ...errorCorrectionAnswerCases,
  ...dividendPolicyAnswerCases,
  ...accountingPolicyChangeAnswerCases,
  ...fundingNeedForecastAnswerCases,
  ...bondValuationAnswerCases,
  ...stockValuationAnswerCases,
  ...enterpriseValuationAnswerCases,
  ...productPricingAnswerCases,
  ...lessorLeaseAnswerCases,
  ...leaseOrBuyAnswerCases,
  ...optionValuationAnswerCases,
  ...businessCombinationAnswerCases,
  ...sustainableGrowthAnswerCases,
  ...shortTermFinancingAnswerCases,
  ...fairValueMeasurementAnswerCases,
  ...portfolioRiskAnswerCases,
  ...definedBenefitPlanAnswerCases,
  ...convertibleBondAnswerCases,
  ...equityMethodTransitionAnswerCases,
  ...projectSensitivityAnswerCases,
  ...saleLeasebackAnswerCases,
  ...managerialStatementAnalysisAnswerCases,
  ...variableConsiderationAnswerCases,
  ...workingCapitalFinancingAnswerCases,
  ...customerLoyaltyPointsAnswerCases,
  ...safetyStockAnswerCases,
  ...salesWithRightOfReturnAnswerCases,
  ...gradualSupplyAnswerCases,
  ...contractCostsAnswerCases,
  ...unequalLifeProjectsAnswerCases,
  ...significantFinancingAnswerCases,
  ...capitalStructureAnswerCases,
  ...ledgerAccountAnswerCases,
  ...businessEventAnswerCases,
  ...fxRateAnswerCases,
  ...chartAccountAnswerCases,
  ...dimensionConfigAnswerCases,
  ...tradeConfigAnswerCases,
  ...cashForecastAnswerCases,
  ...bankStatementAnswerCases,
  ...deferralScheduleAnswerCases,
];
