// FAMA-20 (D957): the calculator scopes' disclosures by language, one file each, so
// interpret-labels.ts takes them in with one line per language and stays within 250 lines. Later
// calculator scopes append here.
import { inventoryCostingInterpretLabels } from "./interpret-labels-inventory-costing.ts";
import { investmentCenterInterpretLabels } from "./interpret-labels-investment-center.ts";
import { transferPricingInterpretLabels } from "./interpret-labels-transfer-pricing.ts";
import { makeOrBuyInterpretLabels } from "./interpret-labels-make-or-buy.ts";
import { inventoryWriteDownInterpretLabels } from "./interpret-labels-inventory-write-down.ts";
import { keepOrDropInterpretLabels } from "./interpret-labels-keep-or-drop.ts";
import { productMixInterpretLabels } from "./interpret-labels-product-mix.ts";
import { profitAppropriationInterpretLabels } from "./interpret-labels-profit-appropriation.ts";
import { specialOrderInterpretLabels } from "./interpret-labels-special-order.ts";
import { deferredTaxInterpretLabels } from "./interpret-labels-deferred-tax.ts";
import { jobCostingInterpretLabels } from "./interpret-labels-job-costing.ts";
import { equityMethodInterpretLabels } from "./interpret-labels-equity-method.ts";
import { consolidationEliminationInterpretLabels } from "./interpret-labels-consolidation-elimination.ts";
import { leaseLiabilityInterpretLabels } from "./interpret-labels-lease-liability.ts";
import { costingPostingInterpretLabels } from "./interpret-labels-costing-posting.ts";
import { debtInvestmentInterpretLabels } from "./interpret-labels-debt-investment.ts";
import { fvociDebtInterpretLabels } from "./interpret-labels-fvoci-debt.ts";
import { fairValueInvestmentInterpretLabels } from "./interpret-labels-fair-value-investment.ts";
import { costingRunInterpretLabels } from "./interpret-labels-costing-run.ts";
import { tradeSettlementInterpretLabels } from "./interpret-labels-trade-settlement.ts";
import { expectedCreditLossInterpretLabels } from "./interpret-labels-expected-credit-loss.ts";
import { bondPayableInterpretLabels } from "./interpret-labels-bond-payable.ts";
import { fixedAssetDepreciationInterpretLabels } from "./interpret-labels-fixed-asset-depreciation.ts";
import { variableCostingInterpretLabels } from "./interpret-labels-variable-costing.ts";
import { revenueRecognitionInterpretLabels } from "./interpret-labels-revenue-recognition.ts";
import { supportAllocationInterpretLabels } from "./interpret-labels-support-allocation.ts";
import { intangibleAssetInterpretLabels } from "./interpret-labels-intangible-asset.ts";
import { jointProductsInterpretLabels } from "./interpret-labels-joint-products.ts";
import { earningsPerShareInterpretLabels } from "./interpret-labels-earnings-per-share.ts";
import { cashBudgetInterpretLabels } from "./interpret-labels-cash-budget.ts";
import { provisionsInterpretLabels } from "./interpret-labels-provisions.ts";
import { economicOrderQuantityInterpretLabels } from "./interpret-labels-economic-order-quantity.ts";
import { borrowingCostsInterpretLabels } from "./interpret-labels-borrowing-costs.ts";
import { highLowInterpretLabels } from "./interpret-labels-high-low.ts";
import { salesMixInterpretLabels } from "./interpret-labels-sales-mix.ts";
import { governmentGrantInterpretLabels } from "./interpret-labels-government-grant.ts";
import { investmentPropertyInterpretLabels } from "./interpret-labels-investment-property.ts";
import { assetGroupImpairmentInterpretLabels } from "./interpret-labels-asset-group-impairment.ts";
import { costOfCapitalInterpretLabels } from "./interpret-labels-cost-of-capital.ts";
import { economicValueAddedInterpretLabels } from "./interpret-labels-economic-value-added.ts";
import { shareBasedPaymentInterpretLabels } from "./interpret-labels-share-based-payment.ts";
import { debtRestructuringInterpretLabels } from "./interpret-labels-debt-restructuring.ts";
import { creditPolicyInterpretLabels } from "./interpret-labels-credit-policy.ts";
import { optimalCashBalanceInterpretLabels } from "./interpret-labels-optimal-cash-balance.ts";
import { nonmonetaryExchangeInterpretLabels } from "./interpret-labels-nonmonetary-exchange.ts";
import { fxStatementTranslationInterpretLabels } from "./interpret-labels-fx-statement-translation.ts";
import { heldForSaleInterpretLabels } from "./interpret-labels-held-for-sale.ts";
import { financialLeverageInterpretLabels } from "./interpret-labels-financial-leverage.ts";
import { subsequentEventsInterpretLabels } from "./interpret-labels-subsequent-events.ts";
import { errorCorrectionInterpretLabels } from "./interpret-labels-error-correction.ts";
import { dividendPolicyInterpretLabels } from "./interpret-labels-dividend-policy.ts";
import { accountingPolicyChangeInterpretLabels } from "./interpret-labels-accounting-policy-change.ts";
import { fundingNeedForecastInterpretLabels } from "./interpret-labels-funding-need-forecast.ts";
import { bondValuationInterpretLabels } from "./interpret-labels-bond-valuation.ts";
import { stockValuationInterpretLabels } from "./interpret-labels-stock-valuation.ts";
import { enterpriseValuationInterpretLabels } from "./interpret-labels-enterprise-valuation.ts";
import { productPricingInterpretLabels } from "./interpret-labels-product-pricing.ts";
import { lessorLeaseInterpretLabels } from "./interpret-labels-lessor-lease.ts";
import { leaseOrBuyInterpretLabels } from "./interpret-labels-lease-or-buy.ts";
import { optionValuationInterpretLabels } from "./interpret-labels-option-valuation.ts";
import { businessCombinationInterpretLabels } from "./interpret-labels-business-combination.ts";
import { sustainableGrowthInterpretLabels } from "./interpret-labels-sustainable-growth.ts";
import { shortTermFinancingInterpretLabels } from "./interpret-labels-short-term-financing.ts";
import { fairValueMeasurementInterpretLabels } from "./interpret-labels-fair-value-measurement.ts";
import { portfolioRiskInterpretLabels } from "./interpret-labels-portfolio-risk.ts";
import { definedBenefitPlanInterpretLabels } from "./interpret-labels-defined-benefit-plan.ts";
import { convertibleBondInterpretLabels } from "./interpret-labels-convertible-bond.ts";
import { equityMethodTransitionInterpretLabels } from "./interpret-labels-equity-method-transition.ts";
import { projectSensitivityInterpretLabels } from "./interpret-labels-project-sensitivity.ts";
import { saleLeasebackInterpretLabels } from "./interpret-labels-sale-leaseback.ts";
import { managerialStatementAnalysisInterpretLabels } from "./interpret-labels-managerial-statement-analysis.ts";
import { variableConsiderationInterpretLabels } from "./interpret-labels-variable-consideration.ts";
import { workingCapitalFinancingInterpretLabels } from "./interpret-labels-working-capital-financing.ts";
import { customerLoyaltyPointsInterpretLabels } from "./interpret-labels-customer-loyalty-points.ts";
import { safetyStockInterpretLabels } from "./interpret-labels-safety-stock.ts";
import { salesWithRightOfReturnInterpretLabels } from "./interpret-labels-sales-with-right-of-return.ts";
import { gradualSupplyInterpretLabels } from "./interpret-labels-gradual-supply.ts";
import { contractCostsInterpretLabels } from "./interpret-labels-contract-costs.ts";
import { significantFinancingInterpretLabels } from "./interpret-labels-significant-financing.ts";
import { unequalLifeProjectsInterpretLabels } from "./interpret-labels-unequal-life-projects.ts";
import { capitalStructureInterpretLabels } from "./interpret-labels-capital-structure.ts";
import { tradeActionInterpretLabels } from "./interpret-labels-trade-action.ts";
import { ledgerAccountInterpretLabels } from "./interpret-labels-ledger-account.ts";
import { businessEventInterpretLabels } from "./interpret-labels-business-event.ts";
import { fxRateInterpretLabels } from "./interpret-labels-fx-rate.ts";
import { chartAccountInterpretLabels } from "./interpret-labels-chart-account.ts";
import { dimensionConfigInterpretLabels } from "./interpret-labels-dimension-config.ts";
import { tradeConfigInterpretLabels } from "./interpret-labels-trade-config.ts";
import { cashForecastInterpretLabels } from "./interpret-labels-cash-forecast.ts";
import { bankStatementInterpretLabels } from "./interpret-labels-bank-statement.ts";
import { deferralScheduleInterpretLabels } from "./interpret-labels-deferral-schedule.ts";

export const calculatorInterpretLabels = {
  zh: {
    specialOrder: specialOrderInterpretLabels.zh,
    inventoryCosting: inventoryCostingInterpretLabels.zh,
    makeOrBuy: makeOrBuyInterpretLabels.zh,
    inventoryWriteDown: inventoryWriteDownInterpretLabels.zh,
    keepOrDrop: keepOrDropInterpretLabels.zh,
    productMix: productMixInterpretLabels.zh,
    profitAppropriation: profitAppropriationInterpretLabels.zh,
    investmentCenter: investmentCenterInterpretLabels.zh,
    transferPricing: transferPricingInterpretLabels.zh,
    deferredTax: deferredTaxInterpretLabels.zh,
    jobCosting: jobCostingInterpretLabels.zh,
    equityMethod: equityMethodInterpretLabels.zh,
    consolidationElimination: consolidationEliminationInterpretLabels.zh,
    leaseLiability: leaseLiabilityInterpretLabels.zh,
    costingPosting: costingPostingInterpretLabels.zh,
    debtInvestment: debtInvestmentInterpretLabels.zh,
    fvociDebt: fvociDebtInterpretLabels.zh,
    fairValueInvestment: fairValueInvestmentInterpretLabels.zh,
    costingRun: costingRunInterpretLabels.zh,
    tradeSettlement: tradeSettlementInterpretLabels.zh,
    expectedCreditLoss: expectedCreditLossInterpretLabels.zh,
    bondPayable: bondPayableInterpretLabels.zh,
    fixedAssetDepreciation: fixedAssetDepreciationInterpretLabels.zh,
    variableCosting: variableCostingInterpretLabels.zh,
    revenueRecognition: revenueRecognitionInterpretLabels.zh,
    supportAllocation: supportAllocationInterpretLabels.zh,
    intangibleAsset: intangibleAssetInterpretLabels.zh,
    jointProducts: jointProductsInterpretLabels.zh,
    earningsPerShare: earningsPerShareInterpretLabels.zh,
    cashBudget: cashBudgetInterpretLabels.zh,
    provisions: provisionsInterpretLabels.zh,
    economicOrderQuantity: economicOrderQuantityInterpretLabels.zh,
    borrowingCosts: borrowingCostsInterpretLabels.zh,
    highLow: highLowInterpretLabels.zh,
    salesMix: salesMixInterpretLabels.zh,
    governmentGrant: governmentGrantInterpretLabels.zh,
    investmentProperty: investmentPropertyInterpretLabels.zh,
    assetGroupImpairment: assetGroupImpairmentInterpretLabels.zh,
    costOfCapital: costOfCapitalInterpretLabels.zh,
    economicValueAdded: economicValueAddedInterpretLabels.zh,
    shareBasedPayment: shareBasedPaymentInterpretLabels.zh,
    debtRestructuring: debtRestructuringInterpretLabels.zh,
    creditPolicy: creditPolicyInterpretLabels.zh,
    optimalCashBalance: optimalCashBalanceInterpretLabels.zh,
    nonmonetaryExchange: nonmonetaryExchangeInterpretLabels.zh,
    fxStatementTranslation: fxStatementTranslationInterpretLabels.zh,
    heldForSale: heldForSaleInterpretLabels.zh,
    financialLeverage: financialLeverageInterpretLabels.zh,
    subsequentEvents: subsequentEventsInterpretLabels.zh,
    errorCorrection: errorCorrectionInterpretLabels.zh,
    dividendPolicy: dividendPolicyInterpretLabels.zh,
    accountingPolicyChange: accountingPolicyChangeInterpretLabels.zh,
    fundingNeedForecast: fundingNeedForecastInterpretLabels.zh,
    bondValuation: bondValuationInterpretLabels.zh,
    stockValuation: stockValuationInterpretLabels.zh,
    enterpriseValuation: enterpriseValuationInterpretLabels.zh,
    productPricing: productPricingInterpretLabels.zh,
    lessorLease: lessorLeaseInterpretLabels.zh,
    leaseOrBuy: leaseOrBuyInterpretLabels.zh,
    optionValuation: optionValuationInterpretLabels.zh,
    businessCombination: businessCombinationInterpretLabels.zh,
    sustainableGrowth: sustainableGrowthInterpretLabels.zh,
    shortTermFinancing: shortTermFinancingInterpretLabels.zh,
    fairValueMeasurement: fairValueMeasurementInterpretLabels.zh,
    portfolioRisk: portfolioRiskInterpretLabels.zh,
    definedBenefitPlan: definedBenefitPlanInterpretLabels.zh,
    convertibleBond: convertibleBondInterpretLabels.zh,
    equityMethodTransition: equityMethodTransitionInterpretLabels.zh,
    projectSensitivity: projectSensitivityInterpretLabels.zh,
    saleLeaseback: saleLeasebackInterpretLabels.zh,
    managerialStatementAnalysis: managerialStatementAnalysisInterpretLabels.zh,
    variableConsideration: variableConsiderationInterpretLabels.zh,
    workingCapitalFinancing: workingCapitalFinancingInterpretLabels.zh,
    customerLoyaltyPoints: customerLoyaltyPointsInterpretLabels.zh,
    safetyStock: safetyStockInterpretLabels.zh,
    salesWithRightOfReturn: salesWithRightOfReturnInterpretLabels.zh,
    gradualSupply: gradualSupplyInterpretLabels.zh,
    contractCosts: contractCostsInterpretLabels.zh,
    unequalLifeProjects: unequalLifeProjectsInterpretLabels.zh,
    significantFinancing: significantFinancingInterpretLabels.zh,
    capitalStructure: capitalStructureInterpretLabels.zh,
    tradeAction: tradeActionInterpretLabels.zh,
    ledgerAccount: ledgerAccountInterpretLabels.zh,
    businessEvent: businessEventInterpretLabels.zh,
    fxRate: fxRateInterpretLabels.zh,
    chartAccount: chartAccountInterpretLabels.zh,
    dimensionConfig: dimensionConfigInterpretLabels.zh,
    tradeConfig: tradeConfigInterpretLabels.zh,
    cashForecast: cashForecastInterpretLabels.zh,
    bankStatement: bankStatementInterpretLabels.zh,
    deferralSchedule: deferralScheduleInterpretLabels.zh,
  },
  en: {
    specialOrder: specialOrderInterpretLabels.en,
    inventoryCosting: inventoryCostingInterpretLabels.en,
    makeOrBuy: makeOrBuyInterpretLabels.en,
    inventoryWriteDown: inventoryWriteDownInterpretLabels.en,
    keepOrDrop: keepOrDropInterpretLabels.en,
    productMix: productMixInterpretLabels.en,
    profitAppropriation: profitAppropriationInterpretLabels.en,
    investmentCenter: investmentCenterInterpretLabels.en,
    transferPricing: transferPricingInterpretLabels.en,
    deferredTax: deferredTaxInterpretLabels.en,
    jobCosting: jobCostingInterpretLabels.en,
    equityMethod: equityMethodInterpretLabels.en,
    consolidationElimination: consolidationEliminationInterpretLabels.en,
    leaseLiability: leaseLiabilityInterpretLabels.en,
    costingPosting: costingPostingInterpretLabels.en,
    debtInvestment: debtInvestmentInterpretLabels.en,
    fvociDebt: fvociDebtInterpretLabels.en,
    fairValueInvestment: fairValueInvestmentInterpretLabels.en,
    costingRun: costingRunInterpretLabels.en,
    tradeSettlement: tradeSettlementInterpretLabels.en,
    expectedCreditLoss: expectedCreditLossInterpretLabels.en,
    bondPayable: bondPayableInterpretLabels.en,
    fixedAssetDepreciation: fixedAssetDepreciationInterpretLabels.en,
    variableCosting: variableCostingInterpretLabels.en,
    revenueRecognition: revenueRecognitionInterpretLabels.en,
    supportAllocation: supportAllocationInterpretLabels.en,
    intangibleAsset: intangibleAssetInterpretLabels.en,
    jointProducts: jointProductsInterpretLabels.en,
    earningsPerShare: earningsPerShareInterpretLabels.en,
    cashBudget: cashBudgetInterpretLabels.en,
    provisions: provisionsInterpretLabels.en,
    economicOrderQuantity: economicOrderQuantityInterpretLabels.en,
    borrowingCosts: borrowingCostsInterpretLabels.en,
    highLow: highLowInterpretLabels.en,
    salesMix: salesMixInterpretLabels.en,
    governmentGrant: governmentGrantInterpretLabels.en,
    investmentProperty: investmentPropertyInterpretLabels.en,
    assetGroupImpairment: assetGroupImpairmentInterpretLabels.en,
    costOfCapital: costOfCapitalInterpretLabels.en,
    economicValueAdded: economicValueAddedInterpretLabels.en,
    shareBasedPayment: shareBasedPaymentInterpretLabels.en,
    debtRestructuring: debtRestructuringInterpretLabels.en,
    creditPolicy: creditPolicyInterpretLabels.en,
    optimalCashBalance: optimalCashBalanceInterpretLabels.en,
    nonmonetaryExchange: nonmonetaryExchangeInterpretLabels.en,
    fxStatementTranslation: fxStatementTranslationInterpretLabels.en,
    heldForSale: heldForSaleInterpretLabels.en,
    financialLeverage: financialLeverageInterpretLabels.en,
    subsequentEvents: subsequentEventsInterpretLabels.en,
    errorCorrection: errorCorrectionInterpretLabels.en,
    dividendPolicy: dividendPolicyInterpretLabels.en,
    accountingPolicyChange: accountingPolicyChangeInterpretLabels.en,
    fundingNeedForecast: fundingNeedForecastInterpretLabels.en,
    bondValuation: bondValuationInterpretLabels.en,
    stockValuation: stockValuationInterpretLabels.en,
    enterpriseValuation: enterpriseValuationInterpretLabels.en,
    productPricing: productPricingInterpretLabels.en,
    lessorLease: lessorLeaseInterpretLabels.en,
    leaseOrBuy: leaseOrBuyInterpretLabels.en,
    optionValuation: optionValuationInterpretLabels.en,
    businessCombination: businessCombinationInterpretLabels.en,
    sustainableGrowth: sustainableGrowthInterpretLabels.en,
    shortTermFinancing: shortTermFinancingInterpretLabels.en,
    fairValueMeasurement: fairValueMeasurementInterpretLabels.en,
    portfolioRisk: portfolioRiskInterpretLabels.en,
    definedBenefitPlan: definedBenefitPlanInterpretLabels.en,
    convertibleBond: convertibleBondInterpretLabels.en,
    equityMethodTransition: equityMethodTransitionInterpretLabels.en,
    projectSensitivity: projectSensitivityInterpretLabels.en,
    saleLeaseback: saleLeasebackInterpretLabels.en,
    managerialStatementAnalysis: managerialStatementAnalysisInterpretLabels.en,
    variableConsideration: variableConsiderationInterpretLabels.en,
    workingCapitalFinancing: workingCapitalFinancingInterpretLabels.en,
    customerLoyaltyPoints: customerLoyaltyPointsInterpretLabels.en,
    safetyStock: safetyStockInterpretLabels.en,
    salesWithRightOfReturn: salesWithRightOfReturnInterpretLabels.en,
    gradualSupply: gradualSupplyInterpretLabels.en,
    contractCosts: contractCostsInterpretLabels.en,
    unequalLifeProjects: unequalLifeProjectsInterpretLabels.en,
    significantFinancing: significantFinancingInterpretLabels.en,
    capitalStructure: capitalStructureInterpretLabels.en,
    tradeAction: tradeActionInterpretLabels.en,
    ledgerAccount: ledgerAccountInterpretLabels.en,
    businessEvent: businessEventInterpretLabels.en,
    fxRate: fxRateInterpretLabels.en,
    chartAccount: chartAccountInterpretLabels.en,
    dimensionConfig: dimensionConfigInterpretLabels.en,
    tradeConfig: tradeConfigInterpretLabels.en,
    cashForecast: cashForecastInterpretLabels.en,
    bankStatement: bankStatementInterpretLabels.en,
    deferralSchedule: deferralScheduleInterpretLabels.en,
  },
} as const;
