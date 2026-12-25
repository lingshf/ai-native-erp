import { inventoryCostingInstructions } from "./inventory-costing.ts";
import { investmentCenterInstructions } from "./investment-center.ts";
import { makeOrBuyInstructions } from "./make-or-buy.ts";
import { inventoryWriteDownInstructions } from "./inventory-write-down.ts";
import { keepOrDropInstructions } from "./keep-or-drop.ts";
import { productMixInstructions } from "./product-mix.ts";
import { profitAppropriationInstructions } from "./profit-appropriation.ts";
import { specialOrderInstructions } from "./special-order.ts";
import { transferPricingInstructions } from "./transfer-pricing.ts";
import { deferredTaxInstructions } from "./deferred-tax.ts";
import { jobCostingInstructions } from "./job-costing.ts";
import { equityMethodInstructions } from "./equity-method.ts";
import { consolidationEliminationInstructions } from "./consolidation-elimination.ts";
import { leaseLiabilityInstructions } from "./lease-liability.ts";
import { costingPostingInstructions } from "./costing-posting.ts";
import { debtInvestmentInstructions } from "./debt-investment.ts";
import { fvociDebtInstructions } from "./fvoci-debt.ts";
import { fairValueInvestmentInstructions } from "./fair-value-investment.ts";
import { costingRunInstructions } from "./costing-run.ts";
import { expectedCreditLossInstructions } from "./expected-credit-loss.ts";
import { bondPayableInstructions } from "./bond-payable.ts";
import { fixedAssetDepreciationInstructions } from "./fixed-asset-depreciation.ts";
import { variableCostingInstructions } from "./variable-costing.ts";
import { revenueRecognitionInstructions } from "./revenue-recognition.ts";
import { supportAllocationInstructions } from "./support-allocation.ts";
import { intangibleAssetInstructions } from "./intangible-asset.ts";
import { jointProductsInstructions } from "./joint-products.ts";
import { earningsPerShareInstructions } from "./earnings-per-share.ts";
import { cashBudgetInstructions } from "./cash-budget.ts";
import { provisionsInstructions } from "./provisions.ts";
import { economicOrderQuantityInstructions } from "./economic-order-quantity.ts";
import { borrowingCostsInstructions } from "./borrowing-costs.ts";
import { highLowInstructions } from "./high-low.ts";
import { salesMixInstructions } from "./sales-mix.ts";
import { governmentGrantInstructions } from "./government-grant.ts";
import { investmentPropertyInstructions } from "./investment-property.ts";
import { assetGroupImpairmentInstructions } from "./asset-group-impairment.ts";
import { costOfCapitalInstructions } from "./cost-of-capital.ts";
import { economicValueAddedInstructions } from "./economic-value-added.ts";
import { shareBasedPaymentInstructions } from "./share-based-payment.ts";
import { debtRestructuringInstructions } from "./debt-restructuring.ts";
import { creditPolicyInstructions } from "./credit-policy.ts";
import { optimalCashBalanceInstructions } from "./optimal-cash-balance.ts";
import { nonmonetaryExchangeInstructions } from "./nonmonetary-exchange.ts";
import { fxStatementTranslationInstructions } from "./fx-statement-translation.ts";
import { heldForSaleInstructions } from "./held-for-sale.ts";
import { financialLeverageInstructions } from "./financial-leverage.ts";
import { subsequentEventsInstructions } from "./subsequent-events.ts";
import { errorCorrectionInstructions } from "./error-correction.ts";
import { dividendPolicyInstructions } from "./dividend-policy.ts";
import { accountingPolicyChangeInstructions } from "./accounting-policy-change.ts";
import { fundingNeedForecastInstructions } from "./funding-need-forecast.ts";
import { bondValuationInstructions } from "./bond-valuation.ts";
import { enterpriseValuationInstructions } from "./enterprise-valuation.ts";
import { productPricingInstructions } from "./product-pricing.ts";
import { lessorLeaseInstructions } from "./lessor-lease.ts";
import { leaseOrBuyInstructions } from "./lease-or-buy.ts";
import { optionValuationInstructions } from "./option-valuation.ts";
import { businessCombinationInstructions } from "./business-combination.ts";
import { sustainableGrowthInstructions } from "./sustainable-growth.ts";
import { shortTermFinancingInstructions } from "./short-term-financing.ts";
import { fairValueMeasurementInstructions } from "./fair-value-measurement.ts";
import { portfolioRiskInstructions } from "./portfolio-risk.ts";
import { definedBenefitPlanInstructions } from "./defined-benefit-plan.ts";
import { convertibleBondInstructions } from "./convertible-bond.ts";
import { equityMethodTransitionInstructions } from "./equity-method-transition.ts";
import { projectSensitivityInstructions } from "./project-sensitivity.ts";
import { saleLeasebackInstructions } from "./sale-leaseback.ts";
import { managerialStatementAnalysisInstructions } from "./managerial-statement-analysis.ts";
import { variableConsiderationInstructions } from "./variable-consideration.ts";
import { workingCapitalFinancingInstructions } from "./working-capital-financing.ts";
import { customerLoyaltyPointsInstructions } from "./customer-loyalty-points.ts";
import { safetyStockInstructions } from "./safety-stock.ts";
import { salesWithRightOfReturnInstructions } from "./sales-with-right-of-return.ts";
import { gradualSupplyInstructions } from "./gradual-supply.ts";
import { contractCostsInstructions } from "./contract-costs.ts";
import { unequalLifeProjectsInstructions } from "./unequal-life-projects.ts";
import { significantFinancingInstructions } from "./significant-financing.ts";
import { capitalStructureInstructions } from "./capital-structure.ts";
import { stockValuationInstructions } from "./stock-valuation.ts";

// FAMA-21 (D959): the calculator scopes whose instruction lives beside their scope, joined here with
// the shared rules so ai-interpret.ts takes them in with one line and stays within 250 lines. Later
// calculator scopes append here.

/** Each calculator scope's full instruction: its own text, then `sharedRules` in order. */
export function calculatorBaseInstructions(sharedRules: readonly string[]) {
  const joined = (own: string) => [own, ...sharedRules].join(" ");
  return {
    specialOrder: joined(specialOrderInstructions),
    inventoryCosting: joined(inventoryCostingInstructions),
    makeOrBuy: joined(makeOrBuyInstructions),
    inventoryWriteDown: joined(inventoryWriteDownInstructions),
    keepOrDrop: joined(keepOrDropInstructions),
    productMix: joined(productMixInstructions),
    profitAppropriation: joined(profitAppropriationInstructions),
    investmentCenter: joined(investmentCenterInstructions),
    transferPricing: joined(transferPricingInstructions),
    deferredTax: joined(deferredTaxInstructions),
    jobCosting: joined(jobCostingInstructions),
    equityMethod: joined(equityMethodInstructions),
    consolidationElimination: joined(consolidationEliminationInstructions),
    leaseLiability: joined(leaseLiabilityInstructions),
    costingPosting: joined(costingPostingInstructions),
    debtInvestment: joined(debtInvestmentInstructions),
    fvociDebt: joined(fvociDebtInstructions),
    fairValueInvestment: joined(fairValueInvestmentInstructions),
    costingRun: joined(costingRunInstructions),
    expectedCreditLoss: joined(expectedCreditLossInstructions),
    bondPayable: joined(bondPayableInstructions),
    fixedAssetDepreciation: joined(fixedAssetDepreciationInstructions),
    variableCosting: joined(variableCostingInstructions),
    revenueRecognition: joined(revenueRecognitionInstructions),
    supportAllocation: joined(supportAllocationInstructions),
    intangibleAsset: joined(intangibleAssetInstructions),
    jointProducts: joined(jointProductsInstructions),
    earningsPerShare: joined(earningsPerShareInstructions),
    cashBudget: joined(cashBudgetInstructions),
    provisions: joined(provisionsInstructions),
    economicOrderQuantity: joined(economicOrderQuantityInstructions),
    borrowingCosts: joined(borrowingCostsInstructions),
    highLow: joined(highLowInstructions),
    salesMix: joined(salesMixInstructions),
    governmentGrant: joined(governmentGrantInstructions),
    investmentProperty: joined(investmentPropertyInstructions),
    assetGroupImpairment: joined(assetGroupImpairmentInstructions),
    costOfCapital: joined(costOfCapitalInstructions),
    economicValueAdded: joined(economicValueAddedInstructions),
    shareBasedPayment: joined(shareBasedPaymentInstructions),
    debtRestructuring: joined(debtRestructuringInstructions),
    creditPolicy: joined(creditPolicyInstructions),
    optimalCashBalance: joined(optimalCashBalanceInstructions),
    nonmonetaryExchange: joined(nonmonetaryExchangeInstructions),
    fxStatementTranslation: joined(fxStatementTranslationInstructions),
    heldForSale: joined(heldForSaleInstructions),
    financialLeverage: joined(financialLeverageInstructions),
    subsequentEvents: joined(subsequentEventsInstructions),
    errorCorrection: joined(errorCorrectionInstructions),
    dividendPolicy: joined(dividendPolicyInstructions),
    accountingPolicyChange: joined(accountingPolicyChangeInstructions),
    fundingNeedForecast: joined(fundingNeedForecastInstructions),
    bondValuation: joined(bondValuationInstructions),
    stockValuation: joined(stockValuationInstructions),
    enterpriseValuation: joined(enterpriseValuationInstructions),
    productPricing: joined(productPricingInstructions),
    lessorLease: joined(lessorLeaseInstructions),
    leaseOrBuy: joined(leaseOrBuyInstructions),
    optionValuation: joined(optionValuationInstructions),
    businessCombination: joined(businessCombinationInstructions),
    sustainableGrowth: joined(sustainableGrowthInstructions),
    shortTermFinancing: joined(shortTermFinancingInstructions),
    fairValueMeasurement: joined(fairValueMeasurementInstructions),
    portfolioRisk: joined(portfolioRiskInstructions),
    definedBenefitPlan: joined(definedBenefitPlanInstructions),
    convertibleBond: joined(convertibleBondInstructions),
    equityMethodTransition: joined(equityMethodTransitionInstructions),
    projectSensitivity: joined(projectSensitivityInstructions),
    saleLeaseback: joined(saleLeasebackInstructions),
    managerialStatementAnalysis: joined(managerialStatementAnalysisInstructions),
    variableConsideration: joined(variableConsiderationInstructions),
    workingCapitalFinancing: joined(workingCapitalFinancingInstructions),
    customerLoyaltyPoints: joined(customerLoyaltyPointsInstructions),
    safetyStock: joined(safetyStockInstructions),
    salesWithRightOfReturn: joined(salesWithRightOfReturnInstructions),
    gradualSupply: joined(gradualSupplyInstructions),
    contractCosts: joined(contractCostsInstructions),
    unequalLifeProjects: joined(unequalLifeProjectsInstructions),
    significantFinancing: joined(significantFinancingInstructions),
    capitalStructure: joined(capitalStructureInstructions),
  };
}
