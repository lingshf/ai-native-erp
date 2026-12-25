// AUDIT-13 (D1165): every ✦ scope whose context the server recomputes from the request's own
// figures, with the calculation, context result and claims the search keeps (rule 33).
import {
  bondPayableContextResult,
  borrowingCostsContextResult,
  calculateActivityCosting,
  calculateBadDebtAllowance,
  calculateBankReconciliation,
  calculateBondPayable,
  calculateBorrowingCosts,
  calculateCapitalBudget,
  calculateCashBudget,
  calculateConsolidationElimination,
  calculateCvp,
  calculateDebtInvestment,
  calculateDeferredTax,
  calculateEarningsPerShare,
  calculateEconomicOrderQuantity,
  calculateEquityMethod,
  calculateHighLow,
  calculateExpectedCreditLoss,
  calculateFairValueInvestment,
  calculateFixedAssetDepreciation,
  calculateFlexibleBudget,
  calculateFvociDebt,
  calculateGovernmentGrant,
  calculateIntangibleAsset,
  calculateInventoryCosting,
  calculateInventoryWriteDown,
  calculateInvestmentCenter,
  calculateJobCosting,
  calculateJointProducts,
  calculateKeepOrDrop,
  calculateLeaseLiability,
  calculateMakeOrBuy,
  calculateProcessCosting,
  calculateProductMix,
  calculateProfitAppropriation,
  calculateProvision,
  calculateRevenueRecognition,
  calculateSpecialOrder,
  calculateSupportAllocation,
  calculateTransferPricing,
  calculateVariableCosting,
  debtInvestmentContextResult,
  economicOrderQuantityContextResult,
  type EconomicOrderQuantityInput,
  expectedCreditLossContextResult,
  fairValueInvestmentContextResult,
  fixedAssetDepreciationContextResult,
  flexibleBudgetClaims,
  fvociDebtContextResult,
  type GovernmentGrantInput,
  governmentGrantContextResult,
  investmentPropertyContextResult,
  type HighLowInput,
  type InvestmentPropertyInput,
  type AssetGroupImpairmentInput,
  assetGroupImpairmentContextResult,
  highLowContextResult,
  leaseLiabilityContextResult,
  type ProductMixInputs,
  provisionContextResult,
  calculateSalesMix,
  type SalesMixInput,
  salesMixContextResult,
} from "@erp/core/application";
import {
  investmentCenterClaim,
  keepOrDropClaim,
  makeOrBuyClaim,
  processCostingClaim,
  productMixClaim,
  productMixMarginClaim,
  specialOrderClaim,
} from "./demo-answer-cases-audit-08.ts";
import { calculateInvestmentPropertyInput } from "./demo-answer-cases-investment-property.ts";
import { calculateAssetGroupImpairmentInput } from "./demo-answer-cases-asset-group-impairment.ts";
import {
  type CostOfCapitalInput,
  calculateCostOfCapital,
  costOfCapitalContextResult,
  type EconomicValueAddedInput,
  calculateEconomicValueAdded,
  economicValueAddedContextResult,
  type ShareBasedPaymentInput,
  calculateShareBasedPayment,
  shareBasedPaymentContextResult,
  type DebtRestructuringInput,
  calculateDebtRestructuring,
  debtRestructuringContextResult,
  type CreditPolicyInput,
  calculateCreditPolicy,
  creditPolicyContextResult,
  type OptimalCashBalanceInput,
  calculateOptimalCashBalance,
  optimalCashBalanceContextResult,
  type NonmonetaryExchangeInput,
  calculateNonmonetaryExchange,
  nonmonetaryExchangeContextResult,
  type FxStatementTranslationInput,
  calculateFxStatementTranslation,
  fxStatementTranslationContextResult,
  type HeldForSaleInput,
  calculateHeldForSale,
  heldForSaleContextResult,
  type FinancialLeverageInput,
  calculateFinancialLeverage,
  financialLeverageContextResult,
  type SubsequentEventsInput,
  calculateSubsequentEvents,
  subsequentEventsContextResult,
  type ErrorCorrectionInput,
  calculateErrorCorrection,
  errorCorrectionContextResult,
  type DividendPolicyInput,
  calculateDividendPolicy,
  dividendPolicyContextResult,
  type AccountingPolicyChangeInput,
  calculateAccountingPolicyChange,
  accountingPolicyChangeContextResult,
  type FundingNeedForecastInput,
  calculateFundingNeedForecast,
  fundingNeedForecastContextResult,
  type BondValuationInput,
  calculateBondValuation,
  bondValuationContextResult,
  type StockValuationInput,
  calculateStockValuation,
  stockValuationContextResult,
  type EnterpriseValuationInput,
  calculateEnterpriseValuation,
  enterpriseValuationContextResult,
  type ProductPricingInput,
  calculateProductPricing,
  productPricingContextResult,
  type LessorLeaseInput,
  calculateLessorLease,
  lessorLeaseContextResult,
  type LeaseOrBuyInput,
  calculateLeaseOrBuy,
  leaseOrBuyContextResult,
  type OptionValuationInput,
  calculateOptionValuation,
  optionValuationContextResult,
  type BusinessCombinationInput,
  calculateBusinessCombination,
  businessCombinationContextResult,
  type SustainableGrowthInput,
  calculateSustainableGrowth,
  sustainableGrowthContextResult,
  type ShortTermFinancingInput,
  calculateShortTermFinancing,
  shortTermFinancingContextResult,
  type FairValueMeasurementInput,
  calculateFairValueMeasurement,
  fairValueMeasurementContextResult,
  type PortfolioRiskInput,
  calculatePortfolioRisk,
  portfolioRiskContextResult,
  type DefinedBenefitPlanInput,
  calculateDefinedBenefitPlan,
  definedBenefitPlanContextResult,
  type ConvertibleBondFinancingInput,
  calculateConvertibleBondFinancing,
  convertibleBondContextResult,
  type EquityMethodTransitionInput,
  calculateEquityMethodTransition,
  equityMethodTransitionContextResult,
  type ProjectSensitivityInput,
  calculateProjectSensitivity,
  projectSensitivityContextResult,
  type SaleLeasebackInput,
  calculateSaleLeaseback,
  saleLeasebackContextResult,
  type ManagerialStatementAnalysisInput,
  calculateManagerialStatementAnalysis,
  managerialStatementAnalysisContextResult,
  type VariableConsiderationInput,
  calculateVariableConsideration,
  variableConsiderationContextResult,
  type WorkingCapitalFinancingInput,
  calculateWorkingCapitalFinancing,
  workingCapitalFinancingContextResult,
  type CustomerLoyaltyPointsInput,
  calculateCustomerLoyaltyPoints,
  customerLoyaltyPointsContextResult,
  type SafetyStockInput,
  calculateSafetyStock,
  safetyStockContextResult,
  type SalesWithRightOfReturnInput,
  calculateSalesWithRightOfReturn,
  salesWithRightOfReturnContextResult,
  type GradualSupplyInput,
  calculateGradualSupply,
  gradualSupplyContextResult,
  type ContractCostsInput,
  calculateContractCosts,
  contractCostsContextResult,
  type UnequalLifeProjectsInput,
  calculateUnequalLifeProjects,
  unequalLifeProjectsContextResult,
  type SignificantFinancingInput,
  calculateSignificantFinancing,
  significantFinancingContextResult,
  type CapitalStructureInput,
  calculateCapitalStructure,
  capitalStructureContextResult,
} from "@erp/core/application";
import type { SearchEntry } from "./demo-answer-search.ts";
import { fa11SignGroupOf } from "../../../core/test/support/fa11-sign-inputs.ts";

/** A scope whose context sends `inputs` and the calculation unchanged as its result. */
const sentAsCalculated = (
  scope: string,
  calculate: SearchEntry["calculate"],
  claim?: SearchEntry["claim"],
): SearchEntry => ({ scope, key: "inputs", calculate, claim });

/** A scope whose context's result is the calculation reshaped by `result`. */
const reshaped = (
  scope: string,
  key: SearchEntry["key"],
  calculate: SearchEntry["calculate"],
  result: SearchEntry["result"],
): SearchEntry => ({ scope, key, calculate, result });

/** The calculation without the fields its context does not send. */
const without =
  (...fields: readonly string[]) =>
  (calculated: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(calculated).filter(([field]) => !fields.includes(field)));

const productMixClaims = (inputs: ProductMixInputs) => [
  productMixClaim(inputs),
  productMixMarginClaim(inputs),
];
/** MA-21's claims are decided inside the calculation, so the search keeps the calculated ones. */
const highLowClaims = (input: HighLowInput) => {
  const calculated = calculateHighLow(input);
  return "claims" in calculated ? calculated.claims : undefined;
};
/** MA-22's claims are decided inside the calculation too (FAMA-53, D1174). */
const salesMixClaims = (input: SalesMixInput) => {
  const calculated = calculateSalesMix(input);
  return "claims" in calculated ? calculated.claims : undefined;
};
const economicOrderQuantity = (input: EconomicOrderQuantityInput) =>
  calculateEconomicOrderQuantity(input).result;
/** FA-26's three claims; the years they quote may change with the amounts (D1173 ④). */
const governmentGrantClaims = (input: GovernmentGrantInput) => {
  const calculated = calculateGovernmentGrant(input);
  if (calculated.status !== "calculated") return undefined;
  const { effect, coverage, grossNegative } = calculated.claims;
  return { effect, coverage, grossNegative };
};
/** FA-27's two enum claims; the years they quote may change with the fair values (D1183 ④). */
const investmentPropertyClaims = (input: InvestmentPropertyInput) => {
  const calculated = calculateInvestmentPropertyInput(input);
  if (calculated.status !== "calculated") return undefined;
  const { cumulative, fvLoss } = calculated.claims;
  return { cumulative, fvLoss };
};
/** FA-28's five enum claims; the capped count is only a figure in its sentence (D1192 ④). */
const assetGroupImpairmentClaims = (input: AssetGroupImpairmentInput) => {
  const calculated = calculateAssetGroupImpairmentInput(input);
  if (calculated.status !== "calculated") return undefined;
  const { basis, impairment, goodwill, floor, unallocated } = calculated.claims;
  return { basis, impairment, goodwill, floor, unallocated };
};
/** MA-23's two enum claims, decided inside the calculation (FAMA-56, D1195 ③). */
const costOfCapitalClaims = (input: CostOfCapitalInput) => {
  const calculated = calculateCostOfCapital(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** MA-24's two enum claims, decided inside the calculation (FAMA-57, D1213 ③). */
const economicValueAddedClaims = (input: EconomicValueAddedInput) => {
  const calculated = calculateEconomicValueAdded(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** FA-29's two enum claims, decided inside the calculation (FAMA-58, D1217). */
const shareBasedPaymentClaims = (input: ShareBasedPaymentInput) => {
  const calculated = calculateShareBasedPayment(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** FA-30's two enum claims, decided inside the calculation (FAMA-59, D1225). */
const debtRestructuringClaims = (input: DebtRestructuringInput) => {
  const calculated = calculateDebtRestructuring(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** MA-25's enum claim, decided inside the calculation (FAMA-60, D1232 ③). */
const creditPolicyClaims = (input: CreditPolicyInput) => {
  const calculated = calculateCreditPolicy(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** MA-26's enum claim, decided inside the calculation (FAMA-61, D1233 ③). */
const optimalCashBalanceClaims = (input: OptimalCashBalanceInput) => {
  const calculated = calculateOptimalCashBalance(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** FA-31's two enum claims, decided inside the calculation (FAMA-62, D1240). */
const nonmonetaryExchangeClaims = (input: NonmonetaryExchangeInput) => {
  const calculated = calculateNonmonetaryExchange(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** FA-32's one enum claim, decided inside the calculation (FAMA-63, D1251). */
const fxStatementTranslationClaims = (input: FxStatementTranslationInput) => {
  const calculated = calculateFxStatementTranslation(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** FA-33's two enum claims, decided inside the calculation (FAMA-64, D1256). */
const heldForSaleClaims = (input: HeldForSaleInput) => {
  const calculated = calculateHeldForSale(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** MA-27's three enum claims, decided inside the calculation (FAMA-65, D1258). */
const financialLeverageClaims = (input: FinancialLeverageInput) => {
  const calculated = calculateFinancialLeverage(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** FA-34's two enum claims, decided inside the calculation (FAMA-66, D1261). */
const subsequentEventsClaims = (input: SubsequentEventsInput) => {
  const calculated = calculateSubsequentEvents(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** FA-35's two enum claims, decided inside the calculation (FAMA-67, D1263). */
const errorCorrectionClaims = (input: ErrorCorrectionInput) => {
  const calculated = calculateErrorCorrection(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** MA-28's two enum claims, decided inside the calculation (FAMA-68, D1265). */
const dividendPolicyClaims = (input: DividendPolicyInput) => {
  const calculated = calculateDividendPolicy(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** FA-36's three enum claims, decided inside the calculation (FAMA-69, D1271). */
const accountingPolicyChangeClaims = (input: AccountingPolicyChangeInput) => {
  const calculated = calculateAccountingPolicyChange(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** MA-29's two enum claims, decided inside the calculation (FAMA-70, D1278). */
const fundingNeedForecastClaims = (input: FundingNeedForecastInput) => {
  const calculated = calculateFundingNeedForecast(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** MA-30's two enum claims, decided inside the calculation (FAMA-71, D1285). */
const bondValuationClaims = (input: BondValuationInput) => {
  const calculated = calculateBondValuation(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};
/** MA-31's two enum claims, decided inside the calculation (FAMA-72, D1290). */
const stockValuationClaims = (input: StockValuationInput) => {
  const calculated = calculateStockValuation(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-32's two enum claims, decided inside the calculation (FAMA-73, D1299). */
const enterpriseValuationClaims = (input: EnterpriseValuationInput) => {
  const calculated = calculateEnterpriseValuation(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-33's two enum claims, decided inside the calculation (FAMA-76, D1310). */
const productPricingClaims = (input: ProductPricingInput) => {
  const calculated = calculateProductPricing(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** FA-38's two enum claims, decided inside the calculation (FAMA-75, D1309). */
const lessorLeaseClaims = (input: LessorLeaseInput) => {
  const calculated = calculateLessorLease(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-34's two enum claims, decided inside the calculation (FAMA-77, D1311). */
const leaseOrBuyClaims = (input: LeaseOrBuyInput) => {
  const calculated = calculateLeaseOrBuy(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-35's two enum claims, decided inside the calculation (FAMA-78, D1312). */
const optionValuationClaims = (input: OptionValuationInput) => {
  const calculated = calculateOptionValuation(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** FA-39's two enum claims, decided inside the calculation (FAMA-79, D1315). */
const businessCombinationClaims = (input: BusinessCombinationInput) => {
  const calculated = calculateBusinessCombination(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-36's one enum claim, decided inside the calculation (FAMA-80, D1316). */
const sustainableGrowthClaims = (input: SustainableGrowthInput) => {
  const calculated = calculateSustainableGrowth(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-37's one enum claim, decided inside the calculation (FAMA-81, D1319). */
const shortTermFinancingClaims = (input: ShortTermFinancingInput) => {
  const calculated = calculateShortTermFinancing(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** FA-40's one enum claim, decided inside the calculation (FAMA-82, D1321). */
const fairValueMeasurementClaims = (input: FairValueMeasurementInput) => {
  const calculated = calculateFairValueMeasurement(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-38's one enum claim, decided inside the calculation (FAMA-83, D1322). */
const portfolioRiskClaims = (input: PortfolioRiskInput) => {
  const calculated = calculatePortfolioRisk(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/**
 * FA-41's one enum claim, decided inside the calculation, and the signs that choose each
 * remeasurement part's wording (FAMA-84, D1326).
 */
const definedBenefitPlanClaims = (input: DefinedBenefitPlanInput) => {
  const calculated = calculateDefinedBenefitPlan(input);
  if (calculated.status !== "calculated") return undefined;
  const signs = [calculated.actuarialLoss, calculated.returnExcludingInterest].map((amount) =>
    Math.sign(Number(amount)),
  );
  return { ...calculated.claims, signs };
};

/** MA-39's two enum claims, decided inside the calculation (FAMA-85, D1327). */
const convertibleBondClaims = (input: ConvertibleBondFinancingInput) => {
  const calculated = calculateConvertibleBondFinancing(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** FA-42's two enum claims, decided inside the calculation (FAMA-86, D1331). */
const equityMethodTransitionClaims = (input: EquityMethodTransitionInput) => {
  const calculated = calculateEquityMethodTransition(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-40's two enum claims, decided inside the calculation (FAMA-87, D1332). */
const projectSensitivityClaims = (input: ProjectSensitivityInput) => {
  const calculated = calculateProjectSensitivity(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** FA-43's two enum claims, decided inside the calculation (FAMA-88, D1336). */
const saleLeasebackClaims = (input: SaleLeasebackInput) => {
  const calculated = calculateSaleLeaseback(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-41's two enum claims, decided inside the calculation (FAMA-89, D1337). */
const managerialStatementAnalysisClaims = (input: ManagerialStatementAnalysisInput) => {
  const calculated = calculateManagerialStatementAnalysis(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** FA-44's two enum claims, decided inside the calculation (FAMA-90, D1340). */
const variableConsiderationClaims = (input: VariableConsiderationInput) => {
  const calculated = calculateVariableConsideration(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-42's two enum claims, decided inside the calculation (FAMA-91, D1341). */
const workingCapitalFinancingClaims = (input: WorkingCapitalFinancingInput) => {
  const calculated = calculateWorkingCapitalFinancing(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** FA-45's two enum claims, decided inside the calculation (FAMA-92, D1347). */
const customerLoyaltyPointsClaims = (input: CustomerLoyaltyPointsInput) => {
  const calculated = calculateCustomerLoyaltyPoints(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-43's two enum claims, decided inside the calculation (FAMA-93, D1348). */
const safetyStockClaims = (input: SafetyStockInput) => {
  const calculated = calculateSafetyStock(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** FA-46's two enum claims, decided inside the calculation (FAMA-94, D1352). */
const salesWithRightOfReturnClaims = (input: SalesWithRightOfReturnInput) => {
  const calculated = calculateSalesWithRightOfReturn(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-44's two enum claims, decided inside the calculation (FAMA-95, D1353). */
const gradualSupplyClaims = (input: GradualSupplyInput) => {
  const calculated = calculateGradualSupply(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** FA-47's two enum claims, decided inside the calculation (FAMA-96, D1361). */
const contractCostsClaims = (input: ContractCostsInput) => {
  const calculated = calculateContractCosts(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-45's two enum claims, decided inside the calculation (FAMA-97, D1362). */
const unequalLifeProjectsClaims = (input: UnequalLifeProjectsInput) => {
  const calculated = calculateUnequalLifeProjects(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** FA-48's two enum claims, decided inside the calculation (FAMA-98, D1364). */
const significantFinancingClaims = (input: SignificantFinancingInput) => {
  const calculated = calculateSignificantFinancing(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

/** MA-46's two enum claims, decided inside the calculation (FAMA-99, D1365). */
const capitalStructureClaims = (input: CapitalStructureInput) => {
  const calculated = calculateCapitalStructure(input);
  return calculated.status === "calculated" ? calculated.claims : undefined;
};

export const searchEntries: readonly SearchEntry[] = [
  sentAsCalculated("activityCosting", calculateActivityCosting),
  sentAsCalculated("bankReconciliation", calculateBankReconciliation),
  sentAsCalculated("processCosting", calculateProcessCosting, processCostingClaim),
  sentAsCalculated("badDebtAllowance", calculateBadDebtAllowance),
  sentAsCalculated("specialOrder", calculateSpecialOrder, specialOrderClaim),
  sentAsCalculated("inventoryCosting", calculateInventoryCosting),
  sentAsCalculated("makeOrBuy", calculateMakeOrBuy, makeOrBuyClaim),
  sentAsCalculated("keepOrDrop", calculateKeepOrDrop, keepOrDropClaim),
  sentAsCalculated("productMix", calculateProductMix, productMixClaims),
  sentAsCalculated("inventoryWriteDown", calculateInventoryWriteDown),
  sentAsCalculated("profitAppropriation", calculateProfitAppropriation),
  sentAsCalculated("investmentCenter", calculateInvestmentCenter, investmentCenterClaim),
  sentAsCalculated("transferPricing", calculateTransferPricing),
  sentAsCalculated("deferredTax", calculateDeferredTax, fa11SignGroupOf),
  sentAsCalculated("jobCosting", calculateJobCosting),
  sentAsCalculated("flexibleBudget", calculateFlexibleBudget, flexibleBudgetClaims),
  sentAsCalculated("capitalBudget", calculateCapitalBudget),
  sentAsCalculated("cvp", calculateCvp),
  sentAsCalculated("equityMethod", calculateEquityMethod),
  sentAsCalculated("consolidationElimination", calculateConsolidationElimination),
  sentAsCalculated("variableCosting", calculateVariableCosting),
  { scope: "revenueRecognition", key: "input", calculate: calculateRevenueRecognition },
  reshaped("leaseLiability", "inputs", calculateLeaseLiability, leaseLiabilityContextResult),
  reshaped("debtInvestment", "inputs", calculateDebtInvestment, debtInvestmentContextResult),
  reshaped("fvociDebt", "inputs", calculateFvociDebt, fvociDebtContextResult),
  reshaped(
    "fairValueInvestment",
    "inputs",
    calculateFairValueInvestment,
    fairValueInvestmentContextResult,
  ),
  reshaped(
    "expectedCreditLoss",
    "inputs",
    calculateExpectedCreditLoss,
    expectedCreditLossContextResult,
  ),
  reshaped("bondPayable", "inputs", calculateBondPayable, bondPayableContextResult),
  reshaped(
    "fixedAssetDepreciation",
    "inputs",
    calculateFixedAssetDepreciation,
    fixedAssetDepreciationContextResult,
  ),
  reshaped("supportAllocation", "input", calculateSupportAllocation, without("status")),
  reshaped("intangibleAsset", "input", calculateIntangibleAsset, without("status")),
  reshaped("jointProducts", "input", calculateJointProducts, without("status", "unitCosts")),
  reshaped("earningsPerShare", "input", calculateEarningsPerShare, without("status")),
  reshaped("cashBudget", "input", calculateCashBudget, without("status", "display")),
  reshaped("provisions", "input", calculateProvision, provisionContextResult),
  reshaped(
    "economicOrderQuantity",
    "input",
    economicOrderQuantity,
    economicOrderQuantityContextResult,
  ),
  reshaped("borrowingCosts", "input", calculateBorrowingCosts, borrowingCostsContextResult),
  {
    ...reshaped("highLow", "input", calculateHighLow, highLowContextResult),
    claim: highLowClaims,
  },
  {
    ...reshaped("salesMix", "input", calculateSalesMix, salesMixContextResult),
    claim: salesMixClaims,
  },
  {
    ...reshaped("governmentGrant", "input", calculateGovernmentGrant, governmentGrantContextResult),
    claim: governmentGrantClaims,
  },
  {
    ...reshaped(
      "investmentProperty",
      "input",
      calculateInvestmentPropertyInput,
      investmentPropertyContextResult,
    ),
    claim: investmentPropertyClaims,
  },
  {
    ...reshaped(
      "assetGroupImpairment",
      "input",
      calculateAssetGroupImpairmentInput,
      assetGroupImpairmentContextResult,
    ),
    claim: assetGroupImpairmentClaims,
  },
  {
    ...reshaped("costOfCapital", "input", calculateCostOfCapital, costOfCapitalContextResult),
    claim: costOfCapitalClaims,
  },
  {
    ...reshaped(
      "economicValueAdded",
      "input",
      calculateEconomicValueAdded,
      economicValueAddedContextResult,
    ),
    claim: economicValueAddedClaims,
  },
  {
    ...reshaped(
      "shareBasedPayment",
      "input",
      calculateShareBasedPayment,
      shareBasedPaymentContextResult,
    ),
    claim: shareBasedPaymentClaims,
  },
  {
    ...reshaped(
      "debtRestructuring",
      "input",
      calculateDebtRestructuring,
      debtRestructuringContextResult,
    ),
    claim: debtRestructuringClaims,
  },
  {
    ...reshaped("creditPolicy", "input", calculateCreditPolicy, creditPolicyContextResult),
    claim: creditPolicyClaims,
  },
  {
    ...reshaped(
      "optimalCashBalance",
      "input",
      calculateOptimalCashBalance,
      optimalCashBalanceContextResult,
    ),
    claim: optimalCashBalanceClaims,
  },
  {
    ...reshaped(
      "nonmonetaryExchange",
      "input",
      calculateNonmonetaryExchange,
      nonmonetaryExchangeContextResult,
    ),
    claim: nonmonetaryExchangeClaims,
  },
  {
    ...reshaped(
      "fxStatementTranslation",
      "input",
      calculateFxStatementTranslation,
      fxStatementTranslationContextResult,
    ),
    claim: fxStatementTranslationClaims,
  },
  {
    ...reshaped("heldForSale", "input", calculateHeldForSale, heldForSaleContextResult),
    claim: heldForSaleClaims,
  },
  {
    ...reshaped(
      "financialLeverage",
      "input",
      calculateFinancialLeverage,
      financialLeverageContextResult,
    ),
    claim: financialLeverageClaims,
  },
  {
    ...reshaped(
      "subsequentEvents",
      "input",
      calculateSubsequentEvents,
      subsequentEventsContextResult,
    ),
    claim: subsequentEventsClaims,
  },
  {
    ...reshaped("errorCorrection", "input", calculateErrorCorrection, errorCorrectionContextResult),
    claim: errorCorrectionClaims,
  },
  {
    ...reshaped("dividendPolicy", "input", calculateDividendPolicy, dividendPolicyContextResult),
    claim: dividendPolicyClaims,
  },
  {
    ...reshaped(
      "accountingPolicyChange",
      "input",
      calculateAccountingPolicyChange,
      accountingPolicyChangeContextResult,
    ),
    claim: accountingPolicyChangeClaims,
  },
  {
    ...reshaped(
      "fundingNeedForecast",
      "input",
      calculateFundingNeedForecast,
      fundingNeedForecastContextResult,
    ),
    claim: fundingNeedForecastClaims,
  },
  {
    ...reshaped("bondValuation", "input", calculateBondValuation, bondValuationContextResult),
    claim: bondValuationClaims,
  },
  {
    ...reshaped("stockValuation", "input", calculateStockValuation, stockValuationContextResult),
    claim: stockValuationClaims,
  },
  {
    ...reshaped(
      "enterpriseValuation",
      "input",
      calculateEnterpriseValuation,
      enterpriseValuationContextResult,
    ),
    claim: enterpriseValuationClaims,
  },
  {
    ...reshaped("productPricing", "input", calculateProductPricing, productPricingContextResult),
    claim: productPricingClaims,
  },
  {
    ...reshaped("lessorLease", "input", calculateLessorLease, lessorLeaseContextResult),
    claim: lessorLeaseClaims,
  },
  {
    ...reshaped("leaseOrBuy", "input", calculateLeaseOrBuy, leaseOrBuyContextResult),
    claim: leaseOrBuyClaims,
  },
  {
    ...reshaped("optionValuation", "input", calculateOptionValuation, optionValuationContextResult),
    claim: optionValuationClaims,
  },
  {
    ...reshaped(
      "businessCombination",
      "input",
      calculateBusinessCombination,
      businessCombinationContextResult,
    ),
    claim: businessCombinationClaims,
  },
  {
    ...reshaped(
      "sustainableGrowth",
      "input",
      calculateSustainableGrowth,
      sustainableGrowthContextResult,
    ),
    claim: sustainableGrowthClaims,
  },
  {
    ...reshaped(
      "shortTermFinancing",
      "input",
      calculateShortTermFinancing,
      shortTermFinancingContextResult,
    ),
    claim: shortTermFinancingClaims,
  },
  {
    ...reshaped(
      "fairValueMeasurement",
      "input",
      calculateFairValueMeasurement,
      fairValueMeasurementContextResult,
    ),
    claim: fairValueMeasurementClaims,
  },
  {
    ...reshaped("portfolioRisk", "input", calculatePortfolioRisk, portfolioRiskContextResult),
    claim: portfolioRiskClaims,
  },
  {
    ...reshaped(
      "definedBenefitPlan",
      "input",
      calculateDefinedBenefitPlan,
      definedBenefitPlanContextResult,
    ),
    claim: definedBenefitPlanClaims,
  },
  {
    ...reshaped(
      "convertibleBond",
      "input",
      calculateConvertibleBondFinancing,
      convertibleBondContextResult,
    ),
    claim: convertibleBondClaims,
  },
  {
    ...reshaped(
      "equityMethodTransition",
      "input",
      calculateEquityMethodTransition,
      equityMethodTransitionContextResult,
    ),
    claim: equityMethodTransitionClaims,
  },
  {
    ...reshaped(
      "projectSensitivity",
      "input",
      calculateProjectSensitivity,
      projectSensitivityContextResult,
    ),
    claim: projectSensitivityClaims,
  },
  {
    ...reshaped("saleLeaseback", "input", calculateSaleLeaseback, saleLeasebackContextResult),
    claim: saleLeasebackClaims,
  },
  {
    ...reshaped(
      "managerialStatementAnalysis",
      "input",
      calculateManagerialStatementAnalysis,
      managerialStatementAnalysisContextResult,
    ),
    claim: managerialStatementAnalysisClaims,
  },
  {
    ...reshaped(
      "variableConsideration",
      "input",
      calculateVariableConsideration,
      variableConsiderationContextResult,
    ),
    claim: variableConsiderationClaims,
  },
  {
    ...reshaped(
      "workingCapitalFinancing",
      "input",
      calculateWorkingCapitalFinancing,
      workingCapitalFinancingContextResult,
    ),
    claim: workingCapitalFinancingClaims,
  },
  {
    ...reshaped(
      "customerLoyaltyPoints",
      "input",
      calculateCustomerLoyaltyPoints,
      customerLoyaltyPointsContextResult,
    ),
    claim: customerLoyaltyPointsClaims,
  },
  {
    ...reshaped("safetyStock", "input", calculateSafetyStock, safetyStockContextResult),
    claim: safetyStockClaims,
  },
  {
    ...reshaped(
      "salesWithRightOfReturn",
      "input",
      calculateSalesWithRightOfReturn,
      salesWithRightOfReturnContextResult,
    ),
    claim: salesWithRightOfReturnClaims,
  },
  {
    ...reshaped("gradualSupply", "input", calculateGradualSupply, gradualSupplyContextResult),
    claim: gradualSupplyClaims,
  },
  {
    ...reshaped("contractCosts", "input", calculateContractCosts, contractCostsContextResult),
    claim: contractCostsClaims,
  },
  {
    ...reshaped(
      "unequalLifeProjects",
      "input",
      calculateUnequalLifeProjects,
      unequalLifeProjectsContextResult,
    ),
    claim: unequalLifeProjectsClaims,
  },
  {
    ...reshaped(
      "significantFinancing",
      "input",
      calculateSignificantFinancing,
      significantFinancingContextResult,
    ),
    claim: significantFinancingClaims,
  },
  {
    ...reshaped(
      "capitalStructure",
      "input",
      calculateCapitalStructure,
      capitalStructureContextResult,
    ),
    claim: capitalStructureClaims,
  },
];

/**
 * D1170, D1176: the scopes each split-off search file searches, chosen by their search time so
 * each search file takes about 10 s on CI Linux, well under its 15 s budget.
 * `demo-ai-answer-search.test.ts` searches every registered scope not listed here.
 */
export const splitSearchScopes = {
  /** `demo-ai-answer-search-slowest.test.ts`, with MA-7's shared extremes. */
  slowest: ["activityCosting", "productMix", "processCosting", "expectedCreditLoss"],
  /** `demo-ai-answer-search-slower.test.ts`. */
  slower: [
    "fvociDebt",
    "flexibleBudget",
    "debtInvestment",
    "earningsPerShare",
    "investmentCenter",
    "profitAppropriation",
    "highLow",
    "fairValueInvestment",
    "salesMix",
    // FAMA-86 (rule 37): the former `slow` file had already passed 15 s, so FA-42 joined this one.
    "equityMethodTransition",
  ],
  // Backlog 39 (D1170, rule 37): the former `slow` list, split four ways by each scope's CI
  // search time; Backlog 47 (D1354–D1356) split it six ways, so each file takes about 6.5 s on
  // a fast runner and stays under 12 s on a slow one. A new scope joins the file that takes the
  // least time; a file past 12 s is reported before anything else joins it. Those times count
  // only samples from ci.yml's `test shards` jobs that D1179 accepts as valid.
  /** `demo-ai-answer-search-slow-1.test.ts`. */
  slow1: [
    "subsequentEvents",
    "fundingNeedForecast",
    "productPricing",
    "businessCombination",
    "shortTermFinancing",
    "projectSensitivity",
    "saleLeaseback",
    // FAMA-94 (D1351): slow-1 took the least time (3.9 s) in the latest D1179-valid sample, run
    // 51501034294 at 79dc1f12, so FA-46 joined it.
    "salesWithRightOfReturn",
    // FAMA-95 (D1351): MA-44 joins slow-1, the least time in the latest D1179-valid CI sample
    // after Backlog 47 (run 51501034294: 3.9 s).
    "gradualSupply",
  ],
  /** `demo-ai-answer-search-slow-2.test.ts`. */
  slow2: [
    "optimalCashBalance",
    "nonmonetaryExchange",
    "dividendPolicy",
    "lessorLease",
    "sustainableGrowth",
    "portfolioRisk",
    "definedBenefitPlan",
    // FAMA-91 (D1342): MA-42 joins the end of this file, as the TL ruled from D1179-valid samples.
    "workingCapitalFinancing",
    // FAMA-92 (D1347): FA-45 joins slow-2, the least valid CI time when S85 was planned.
    "customerLoyaltyPoints",
  ],
  /** `demo-ai-answer-search-slow-3.test.ts`. */
  slow3: [
    "economicValueAdded",
    "shareBasedPayment",
    "debtRestructuring",
    "enterpriseValuation",
    "leaseOrBuy",
    "optionValuation",
    // FAMA-96 (D1361): the two latest D1179-valid samples disagree (slow-4 least in 51513882505,
    // slow-6 in 51510485780), so FA-47 joins slow-3, the least sum (5,417 + 5,190 ms).
    "contractCosts",
  ],
  /** `demo-ai-answer-search-slow-4.test.ts`. */
  slow4: [
    "costOfCapital",
    "creditPolicy",
    "heldForSale",
    "errorCorrection",
    "accountingPolicyChange",
    "bondValuation",
    // FAMA-97 (D1362, S85 action 5): MA-45 joins slow-4, the least two-sample sum (8.5 s)
    // in the two latest D1179-valid samples, runs 51542617397 and 51541233586.
    "unequalLifeProjects",
    // FAMA-98 (D1364, S85 action 5): the two latest D1179-valid samples disagree (slow-6 least in
    // 51799209727, slow-4 in 51539682682), so FA-48 joins slow-4, the least sum (5.30 + 3.95 s).
    "significantFinancing",
  ],
  // Backlog 47 (D1354–D1356): slow-5 and slow-6 take scopes moved out of slow-1 to slow-4,
  // chosen by each scope's median CI search time.
  /** `demo-ai-answer-search-slow-5.test.ts`. */
  slow5: [
    // Backlog 47 moved these in: the first two from slow-2, the next two from slow-3,
    // financialLeverage from slow-4.
    "convertibleBond",
    "managerialStatementAnalysis",
    "fxStatementTranslation",
    "fairValueMeasurement",
    "financialLeverage",
  ],
  /** `demo-ai-answer-search-slow-6.test.ts`. */
  slow6: [
    // Backlog 47 moved this in from slow-1.
    "assetGroupImpairment",
    // FAMA-90 (D1342, revising D1339): slow-3 took the least valid CI time, so FA-44 joined it.
    // Backlog 47 moved it in from slow-3.
    "variableConsideration",
    // FAMA-93 (D1348): slow-3 took the second least valid CI time after slow-2, which FA-45 joined.
    // Backlog 47 moved it in from slow-3.
    "safetyStock",
    // Backlog 47 moved this in from slow-4.
    "stockValuation",
    // FAMA-99 (D1365): slow-6 took the least time in both latest D1179-valid samples, runs
    // 51799209727 (2.6 s) and 51545491983 (4.2 s), so MA-46 joins it.
    "capitalStructure",
  ],
} as const satisfies Record<string, readonly string[]>;
export type SearchFile = keyof typeof splitSearchScopes | "main";

/** The search file that searches `entry`'s scope. */
export function searchFileOf({ scope }: SearchEntry): SearchFile {
  const split = Object.entries(splitSearchScopes).find(([, scopes]) =>
    (scopes as readonly string[]).includes(scope),
  );
  return (split?.[0] as SearchFile | undefined) ?? "main";
}

/** The registered entries `file` searches. */
export const entriesSearchedIn = (file: SearchFile) =>
  searchEntries.filter((entry) => searchFileOf(entry) === file);

/** Scopes recomputed from their inputs that the search does not register, each with its reason. */
export const searchExceptions: Readonly<Record<string, string>> = {};
