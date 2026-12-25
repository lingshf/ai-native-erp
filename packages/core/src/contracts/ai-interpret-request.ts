import { z } from "zod";
import { activityCostingInputSchema } from "./activity-costing.ts";
import { aiInterpretRequestSchema, aiInterpretScopeSchema } from "./ai-interpret.ts";
import { bankReconciliationInputSchema } from "./bank-reconciliation.ts";
import { capitalBudgetInputSchema } from "./capital-budgeting.ts";
import { flexibleBudgetInputSchema } from "./flexible-budget.ts";
import { processCostingInputSchema } from "./process-costing.ts";
import { badDebtAllowanceInputSchema } from "./bad-debt-allowance.ts";
import { specialOrderInputSchema } from "./special-order.ts";
import { inventoryCostingInputSchema } from "./inventory-costing.ts";
import { makeOrBuyInputSchema } from "./make-or-buy.ts";
import { inventoryWriteDownInputSchema } from "./inventory-write-down.ts";
import { keepOrDropInputSchema } from "./keep-or-drop.ts";
import { productMixInputSchema } from "./product-mix.ts";
import { companyCodeSchema } from "./master-data.ts";
import { profitAppropriationInputSchema } from "./profit-appropriation.ts";
import { investmentCenterInputSchema } from "./investment-center.ts";
import { transferPricingInputSchema } from "./transfer-pricing.ts";
import { tradeInvoiceListQuerySchema } from "./trade-documents.ts";
import { tradeOrderListQuerySchema } from "./trade-documents.ts";
import { tradeSettlementCommandSchema, tradeSettlementConfirmSchema } from "./trade-documents.ts";
import { deferredTaxInputSchema } from "./deferred-tax-schema.ts";
import { jobCostingInputSchema } from "./job-costing-schema.ts";
import { equityMethodInputSchema } from "./equity-method-schema.ts";
import { consolidationEliminationInputSchema } from "./consolidation-elimination-schema.ts";
import { leaseLiabilityInputSchema } from "./lease-liability-schema.ts";
import { costingPostingRequestSchema, costingRunIdSchema } from "./costing-posting-schema.ts";
import { debtInvestmentInputSchema } from "./debt-investment-schema.ts";
import { fvociDebtInputSchema } from "./fvoci-debt-schema.ts";
import { fairValueInvestmentInputSchema } from "./fair-value-investment-schema.ts";
import { expectedCreditLossInputSchema } from "./expected-credit-loss-schema.ts";
import { bondPayableInputSchema } from "./bond-payable-schema.ts";
import { tradeActionCommandSchema, tradeActionConfirmSchema } from "./trade-documents.ts";
import { fixedAssetDepreciationInputSchema } from "./fixed-asset-depreciation-schema.ts";
import { variableCostingInputSchema } from "./variable-costing-schema.ts";
import { revenueRecognitionInputSchema } from "./revenue-recognition-schema.ts";
import { supportAllocationInputSchema } from "./support-allocation-schema.ts";
import { intangibleAssetInputSchema } from "./intangible-asset-schema.ts";
import { jointProductsInputSchema } from "./joint-products-schema.ts";
import { earningsPerShareInputSchema } from "./earnings-per-share-schema.ts";
import { cashBudgetInputSchema } from "./cash-budget-schema.ts";
import { provisionInputSchema } from "./provisions-schema.ts";
import { economicOrderQuantityInputSchema } from "./economic-order-quantity-schema.ts";
import { borrowingCostsInputSchema } from "./borrowing-costs-schema.ts";
import { highLowInputSchema } from "./high-low-schema.ts";
import { salesMixInputSchema } from "./sales-mix-schema.ts";
import {
  CASH_FORECAST_MAX_DELAY,
  CASH_FORECAST_MAX_WEEKS,
  cashForecastOverdueValues,
} from "./cash-forecast.ts";
import { governmentGrantInputSchema } from "./government-grant-schema.ts";
import { investmentPropertyInputSchema } from "./investment-property-schema.ts";
import { assetGroupImpairmentInputSchema } from "./asset-group-impairment-schema.ts";
import { costOfCapitalInputSchema } from "./cost-of-capital-schema.ts";
import { economicValueAddedInputSchema } from "./economic-value-added-schema.ts";
import { shareBasedPaymentInputSchema } from "./share-based-payment-schema.ts";
import { debtRestructuringInputSchema } from "./debt-restructuring-schema.ts";
import { creditPolicyInputSchema } from "./credit-policy-schema.ts";
import { optimalCashBalanceInputSchema } from "./optimal-cash-balance-schema.ts";
import { nonmonetaryExchangeInputSchema } from "./nonmonetary-exchange-schema.ts";
import { fxStatementTranslationInputSchema } from "./fx-statement-translation-schema.ts";
import { heldForSaleInputSchema } from "./held-for-sale-schema.ts";
import { financialLeverageInputSchema } from "./financial-leverage-schema.ts";
import { subsequentEventsInputSchema } from "./subsequent-events-schema.ts";
import { errorCorrectionInputSchema } from "./error-correction-schema.ts";
import { dividendPolicyInputSchema } from "./dividend-policy-schema.ts";
import { accountingPolicyChangeInputSchema } from "./accounting-policy-change-schema.ts";
import { fundingNeedForecastInputSchema } from "./funding-need-forecast-schema.ts";
import { bondValuationInputSchema } from "./bond-valuation-schema.ts";
import { enterpriseValuationInputSchema } from "./enterprise-valuation-schema.ts";
import { productPricingInputSchema } from "./product-pricing-schema.ts";
import { lessorLeaseInputSchema } from "./lessor-lease-schema.ts";
import { leaseOrBuyInputSchema } from "./lease-or-buy-schema.ts";
import { optionValuationInputSchema } from "./option-valuation-schema.ts";
import { businessCombinationInputSchema } from "./business-combination-schema.ts";
import { sustainableGrowthInputSchema } from "./sustainable-growth-schema.ts";
import { shortTermFinancingInputSchema } from "./short-term-financing-schema.ts";
import { fairValueMeasurementInputSchema } from "./fair-value-measurement-schema.ts";
import { portfolioRiskInputSchema } from "./portfolio-risk-schema.ts";
import { definedBenefitPlanInputSchema } from "./defined-benefit-plan-schema.ts";
import { convertibleBondInputSchema } from "./convertible-bond-schema.ts";
import { equityMethodTransitionInputSchema } from "./equity-method-transition-schema.ts";
import { projectSensitivityInputSchema } from "./project-sensitivity-schema.ts";
import { saleLeasebackInputSchema } from "./sale-leaseback-schema.ts";
import { managerialStatementAnalysisInputSchema } from "./managerial-statement-analysis-schema.ts";
import { variableConsiderationInputSchema } from "./variable-consideration-schema.ts";
import { workingCapitalFinancingInputSchema } from "./working-capital-financing-schema.ts";
import { customerLoyaltyPointsInputSchema } from "./customer-loyalty-points-schema.ts";
import { gradualSupplyInputSchema } from "./gradual-supply-schema.ts";
import { contractCostsInputSchema } from "./contract-costs-schema.ts";
import { unequalLifeProjectsInputSchema } from "./unequal-life-projects-schema.ts";
import { significantFinancingInputSchema } from "./significant-financing-schema.ts";
import { capitalStructureInputSchema } from "./capital-structure-schema.ts";
import { safetyStockInputSchema } from "./safety-stock-schema.ts";
import { salesWithRightOfReturnInputSchema } from "./sales-with-right-of-return-schema.ts";
import { stockValuationInputSchema } from "./stock-valuation-schema.ts";
import { accountCodeSchema } from "./master-data.ts";
import {
  dimensionCodeSchema,
  dimensionConfigSchema,
  dimensionQuerySchema,
  dimensionValueCodeSchema,
} from "./dimensions.ts";
import { fxRateSchema } from "./fx.ts";
import { tradeKindSchema } from "./trade-master.ts";

const tradeInvoiceListScopeSchema = z
  .strictObject({
    kind: z.literal("tradeInvoiceList"),
    party: tradeInvoiceListQuerySchema.shape.party,
    side: tradeInvoiceListQuerySchema.shape.side,
    from: tradeInvoiceListQuerySchema.shape.from,
    to: tradeInvoiceListQuerySchema.shape.to,
  })
  .refine((scope) => !scope.from || !scope.to || scope.from <= scope.to, { path: ["to"] });
const tradeOrderListScopeSchema = z
  .strictObject({
    kind: z.literal("tradeOrderList"),
    party: tradeOrderListQuerySchema.shape.party,
    side: tradeOrderListQuerySchema.shape.side,
    from: tradeOrderListQuerySchema.shape.from,
    to: tradeOrderListQuerySchema.shape.to,
    invoicing: tradeOrderListQuerySchema.shape.invoicing,
  })
  .refine((scope) => !scope.from || !scope.to || scope.from <= scope.to, { path: ["to"] });
const snapshotNumber = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const ledgerAccountScopeSchema = z
  .strictObject({
    kind: z.literal("ledgerAccount"),
    account: accountCodeSchema,
    stage: z.enum(["unadjusted", "adjusted", "postClosing"]),
    dimension: dimensionCodeSchema.optional(),
    value: z.union([dimensionValueCodeSchema, z.literal("~")]).optional(),
    watermark: snapshotNumber,
    accountRevision: snapshotNumber,
  })
  .refine((scope) => (scope.dimension === undefined) === (scope.value === undefined), {
    path: ["value"],
  });
const fxRateScopeSchema = z
  .strictObject({
    kind: z.literal("fxRate"),
    type: fxRateSchema.shape.type,
    currency: fxRateSchema.shape.currency,
    validFrom: fxRateSchema.shape.validFrom,
    version: fxRateSchema.shape.version,
    correctedByShown: fxRateSchema.shape.version.nullable(),
  })
  .refine((scope) => scope.correctedByShown === null || scope.correctedByShown > scope.version, {
    path: ["correctedByShown"],
  });
const dimensionCodeRules = new Map(
  dimensionConfigSchema.options.map((option) => [option.shape.kind.value, option.shape.code]),
);
const dimensionConfigScopeSchema = z
  .strictObject({
    kind: z.literal("dimensionConfig"),
    configKind: dimensionQuerySchema.shape.kind.unwrap(),
    code: z.string(),
    dimension: dimensionCodeSchema.optional(),
    revision: snapshotNumber.min(1),
  })
  .refine((scope) => dimensionCodeRules.get(scope.configKind)?.safeParse(scope.code).success, {
    path: ["code"],
  })
  .refine((scope) => (scope.configKind === "value") === (scope.dimension !== undefined), {
    path: ["dimension"],
  });

// FAMA-12 (D911): the request the interpret route parses and OpenAPI publishes. The browser loads
// `ai-interpret.ts` for the result schema, so the flexible budget input rule stays out of it (it
// would join the first screen); here the light `flexibleBudget` member is swapped for the strict
// fourteen fields of contracts/flexible-budget.ts. Every other scope is taken as it is.
// FAMA-13 (D904) swaps the light `capitalBudget` member the same way, FAMA-15 (D923)
// `activityCosting`, FAMA-16 (D935) `bankReconciliation`, FAMA-17 (D937) `processCosting` and
// FAMA-18 (D944) `badDebtAllowance`, FAMA-19 (D945) `specialOrder`, FAMA-20 (D958)
// `inventoryCosting` and FAMA-21 (D959) `makeOrBuy`, FAMA-22 (D979) `inventoryWriteDown`,
// FAMA-23 (D980) `keepOrDrop`, FAMA-24 (D993) `productMix`, FAMA-25 (D994)
// `profitAppropriation`; AI-15 (D995) holds `inventoryItem` to a product code and a day;
// FAMA-26 (D1007) swaps `investmentCenter`; AI-16 (D1008) holds `tradeOrder` to an order code;
// AI-17 (D1012) holds `tradeQuote` to a quote code; FAMA-27 (D1017) swaps `transferPricing`;
// AI-18 (D1021) holds `tradeInvoiceList` to the invoice list's own filter rules (no `cursor` or
// `limit`).
// AI-19 (D1026) holds `tradeOrderList` to the order list's own filter rules.
// FAMA-28 (D1025) swaps `deferredTax`.
// AI-21 (D1038) holds `tradeInvoice` to a v4 UUID; the scope also takes it only in lower case.
// FAMA-29 (D1031) swaps `jobCosting`.
// FAMA-30 (D1042) swaps `equityMethod`.
// FAMA-31 (D1046) swaps `consolidationElimination`.
// FAMA-32 (D1047) swaps `leaseLiability`.
// GL-COST-01 (D1051) swaps `costingPosting`.
// FAMA-33 (D1055) swaps `debtInvestment`.
// FAMA-34 (D1059) swaps `fvociDebt`.
// FAMA-35 (D1068) swaps `fairValueInvestment`.
// AI-22 (D1067) holds `costingRun` to a v4 UUID, the run detail's own id rule.
// AI-23 (D1072) holds `tradeSettlement` to the settlement preview's own command and fingerprint.
// FAMA-36 (D1070) swaps `expectedCreditLoss`.
// FAMA-37 (D1077) swaps `bondPayable`.
// AI-24 (D1079) holds `tradeAction` to the adjustment preview's own command and fingerprint.
// FAMA-38 (D1086) swaps `fixedAssetDepreciation`.
// FAMA-39 (D1090) swaps `variableCosting`.
// FAMA-41 (D1103) swaps `revenueRecognition`.
// FAMA-42 (D1120) swaps `supportAllocation`.
// FAMA-43 (D1129) swaps `intangibleAsset`.
// FAMA-44 (D1130) swaps `jointProducts`.
// FAMA-46 (D1135) swaps `earningsPerShare`.
// FAMA-47 (D1136) swaps `cashBudget`.
// FAMA-48 (D1141) swaps `provisions`.
// FAMA-49 (D1142) swaps `economicOrderQuantity`.
// FAMA-50 (D1149) swaps `borrowingCosts`.
// FAMA-51 (D1166) swaps `highLow`.
// FAMA-53 (D1174) swaps `salesMix`.
// FAMA-52 (D1173) swaps `governmentGrant`.
// FAMA-54 (D1183) swaps `investmentProperty`.
// FAMA-55 (D1192) swaps `assetGroupImpairment`.
// FAMA-56 (D1195) swaps `costOfCapital`.
// FAMA-57 (D1213) swaps `economicValueAdded`.
// FAMA-58 (D1217) swaps `shareBasedPayment`.
// FAMA-59 (D1225) swaps `debtRestructuring`.
// FAMA-60 (D1232) swaps `creditPolicy`.
// FAMA-61 (D1233) swaps `optimalCashBalance`.
// FAMA-62 (D1240) swaps `nonmonetaryExchange`.
// FAMA-63 (D1251) swaps `fxStatementTranslation`.
// FAMA-64 (D1256) swaps `heldForSale`.
// FAMA-65 (D1258) swaps `financialLeverage`.
// FAMA-66 (D1261) swaps `subsequentEvents`.
// FAMA-67 (D1263) swaps `errorCorrection`.
// FAMA-68 (D1265) swaps `dividendPolicy`.
// FAMA-69 (D1271) swaps `accountingPolicyChange`.
// FAMA-70 (D1278) swaps `fundingNeedForecast`.
// FAMA-71 (D1285) swaps `bondValuation`.
// FAMA-72 (D1290) swaps `stockValuation`.
// FAMA-73 (D1299) swaps `enterpriseValuation`.
// FAMA-76 (D1310) swaps `productPricing`.
// FAMA-75 (D1309) swaps `lessorLease`.
// FAMA-77 (D1311) swaps `leaseOrBuy`.
// FAMA-78 (D1312) swaps `optionValuation`.
// FAMA-79 (D1315) swaps `businessCombination`.
// FAMA-80 (D1316) swaps `sustainableGrowth`.
// FAMA-81 (D1319) swaps `shortTermFinancing`.
// FAMA-82 (D1321) swaps `fairValueMeasurement`.
// FAMA-83 (D1322) swaps `portfolioRisk`.
// FAMA-84 (D1326) swaps `definedBenefitPlan`.
// FAMA-85 (D1327) swaps `convertibleBond`.
// FAMA-86 (D1331) swaps `equityMethodTransition`.
// FAMA-87 (D1332) swaps `projectSensitivity`.
// FAMA-88 (D1336) swaps `saleLeaseback`.
// FAMA-89 (D1337) swaps `managerialStatementAnalysis`.
// FAMA-90 (D1340) swaps `variableConsideration`.
// FAMA-91 (D1341) swaps `workingCapitalFinancing`.
// FAMA-92 (D1347) swaps `customerLoyaltyPoints`.
// FAMA-93 (D1348) swaps `safetyStock`.
// FAMA-94 (D1352) swaps `salesWithRightOfReturn`.
// FAMA-95 (D1353) swaps `gradualSupply`.
// FAMA-96 (D1361) swaps `contractCosts`.
// FAMA-97 (D1362) swaps `unequalLifeProjects`.
// FAMA-98 (D1364) swaps `significantFinancing`.
// FAMA-99 (D1365) swaps `capitalStructure`.
// AI-25 (D1088) holds `ledgerAccount` to the ledger query's codes, a paired dimension and value
// ("~" is unassigned) and both snapshot numbers, which are required.
// AI-28 (D1105) holds `fxRate` to the rate list's own key rules; a shown correction is later.
// AI-27 (D1104) holds `chartAccount` to an account code and the row's positive revision.
// AI-29 (D1121) holds `dimensionConfig` to its configuration kind's own code rule, a parent
// dimension exactly when the kind is `value`, and the row's positive revision.
// AI-31 (D1167) holds `tradeConfig` to a trade kind, a company-style code and a positive revision.
// FG27-A (D1185) holds `cashForecast` to the forecast's integer ranges and a SHA-256 snapshot.
const cashForecastScopeSchema = z.strictObject({
  kind: z.literal("cashForecast"),
  weeks: z.number().int().min(1).max(CASH_FORECAST_MAX_WEEKS),
  arDelay: z.number().int().min(0).max(CASH_FORECAST_MAX_DELAY),
  apDelay: z.number().int().min(0).max(CASH_FORECAST_MAX_DELAY),
  overdue: z.enum(cashForecastOverdueValues),
  snapshot: z.string().regex(/^[0-9a-f]{64}$/u),
});
const strictScopes = [
  z.strictObject({ kind: z.literal("flexibleBudget"), inputs: flexibleBudgetInputSchema }),
  z.strictObject({ kind: z.literal("capitalBudget"), inputs: capitalBudgetInputSchema }),
  z.strictObject({ kind: z.literal("activityCosting"), inputs: activityCostingInputSchema }),
  z.strictObject({ kind: z.literal("bankReconciliation"), inputs: bankReconciliationInputSchema }),
  z.strictObject({ kind: z.literal("processCosting"), inputs: processCostingInputSchema }),
  z.strictObject({ kind: z.literal("badDebtAllowance"), inputs: badDebtAllowanceInputSchema }),
  z.strictObject({ kind: z.literal("specialOrder"), inputs: specialOrderInputSchema }),
  z.strictObject({ kind: z.literal("inventoryCosting"), inputs: inventoryCostingInputSchema }),
  z.strictObject({ kind: z.literal("makeOrBuy"), inputs: makeOrBuyInputSchema }),
  z.strictObject({ kind: z.literal("inventoryWriteDown"), inputs: inventoryWriteDownInputSchema }),
  z.strictObject({ kind: z.literal("keepOrDrop"), inputs: keepOrDropInputSchema }),
  z.strictObject({ kind: z.literal("productMix"), inputs: productMixInputSchema }),
  z.strictObject({
    kind: z.literal("profitAppropriation"),
    inputs: profitAppropriationInputSchema,
  }),
  z.strictObject({
    kind: z.literal("inventoryItem"),
    product: companyCodeSchema,
    asOf: z.iso.date().optional(),
  }),
  z.strictObject({ kind: z.literal("investmentCenter"), inputs: investmentCenterInputSchema }),
  z.strictObject({ kind: z.literal("tradeOrder"), orderId: companyCodeSchema }),
  z.strictObject({ kind: z.literal("tradeQuote"), quoteId: companyCodeSchema }),
  z.strictObject({ kind: z.literal("transferPricing"), inputs: transferPricingInputSchema }),
  tradeInvoiceListScopeSchema,
  tradeOrderListScopeSchema,
  z.strictObject({ kind: z.literal("deferredTax"), inputs: deferredTaxInputSchema }),
  z.strictObject({ kind: z.literal("tradeInvoice"), documentId: z.uuidv4() }),
  z.strictObject({ kind: z.literal("jobCosting"), inputs: jobCostingInputSchema }),
  z.strictObject({ kind: z.literal("equityMethod"), inputs: equityMethodInputSchema }),
  z.strictObject({
    kind: z.literal("consolidationElimination"),
    inputs: consolidationEliminationInputSchema,
  }),
  z.strictObject({ kind: z.literal("leaseLiability"), inputs: leaseLiabilityInputSchema }),
  z.strictObject({ kind: z.literal("costingPosting"), inputs: costingPostingRequestSchema }),
  z.strictObject({ kind: z.literal("debtInvestment"), inputs: debtInvestmentInputSchema }),
  z.strictObject({ kind: z.literal("fvociDebt"), inputs: fvociDebtInputSchema }),
  z.strictObject({
    kind: z.literal("fairValueInvestment"),
    inputs: fairValueInvestmentInputSchema,
  }),
  z.strictObject({ kind: z.literal("costingRun"), runId: costingRunIdSchema }),
  z.strictObject({
    kind: z.literal("tradeSettlement"),
    command: tradeSettlementCommandSchema,
    fingerprint: tradeSettlementConfirmSchema.shape.fingerprint,
  }),
  z.strictObject({
    kind: z.literal("expectedCreditLoss"),
    inputs: expectedCreditLossInputSchema,
  }),
  z.strictObject({ kind: z.literal("bondPayable"), inputs: bondPayableInputSchema }),
  z.strictObject({
    kind: z.literal("tradeAction"),
    command: tradeActionCommandSchema,
    fingerprint: tradeActionConfirmSchema.shape.fingerprint,
  }),
  z.strictObject({
    kind: z.literal("fixedAssetDepreciation"),
    inputs: fixedAssetDepreciationInputSchema,
  }),
  z.strictObject({ kind: z.literal("variableCosting"), inputs: variableCostingInputSchema }),
  z.strictObject({ kind: z.literal("revenueRecognition"), input: revenueRecognitionInputSchema }),
  z.strictObject({ kind: z.literal("supportAllocation"), input: supportAllocationInputSchema }),
  z.strictObject({ kind: z.literal("intangibleAsset"), input: intangibleAssetInputSchema }),
  z.strictObject({ kind: z.literal("jointProducts"), input: jointProductsInputSchema }),
  z.strictObject({ kind: z.literal("earningsPerShare"), input: earningsPerShareInputSchema }),
  z.strictObject({ kind: z.literal("cashBudget"), input: cashBudgetInputSchema }),
  z.strictObject({ kind: z.literal("provisions"), input: provisionInputSchema }),
  z.strictObject({
    kind: z.literal("economicOrderQuantity"),
    input: economicOrderQuantityInputSchema,
  }),
  z.strictObject({ kind: z.literal("borrowingCosts"), input: borrowingCostsInputSchema }),
  z.strictObject({ kind: z.literal("highLow"), input: highLowInputSchema }),
  z.strictObject({ kind: z.literal("salesMix"), input: salesMixInputSchema }),
  z.strictObject({ kind: z.literal("governmentGrant"), input: governmentGrantInputSchema }),
  z.strictObject({ kind: z.literal("investmentProperty"), input: investmentPropertyInputSchema }),
  ledgerAccountScopeSchema,
  fxRateScopeSchema,
  z.strictObject({
    kind: z.literal("chartAccount"),
    code: accountCodeSchema,
    revision: snapshotNumber.min(1),
  }),
  dimensionConfigScopeSchema,
  z.strictObject({
    kind: z.literal("tradeConfig"),
    configKind: tradeKindSchema,
    code: companyCodeSchema,
    revision: snapshotNumber.min(1),
  }),
  cashForecastScopeSchema,
  z.strictObject({
    kind: z.literal("assetGroupImpairment"),
    input: assetGroupImpairmentInputSchema,
  }),
  // FG26-C (§10) holds `bankStatement` to a v4 statement id; the server reads the rest.
  z.strictObject({ kind: z.literal("bankStatement"), statementId: z.uuidv4() }),
  z.strictObject({ kind: z.literal("costOfCapital"), input: costOfCapitalInputSchema }),
  // FG32-A (§10) holds `deferralSchedule` to a v4 schedule id; the server reads the rest.
  z.strictObject({ kind: z.literal("deferralSchedule"), scheduleId: z.uuidv4() }),
  z.strictObject({ kind: z.literal("economicValueAdded"), input: economicValueAddedInputSchema }),
  z.strictObject({ kind: z.literal("shareBasedPayment"), input: shareBasedPaymentInputSchema }),
  z.strictObject({ kind: z.literal("debtRestructuring"), input: debtRestructuringInputSchema }),
  z.strictObject({ kind: z.literal("creditPolicy"), input: creditPolicyInputSchema }),
  z.strictObject({ kind: z.literal("optimalCashBalance"), input: optimalCashBalanceInputSchema }),
  z.strictObject({ kind: z.literal("nonmonetaryExchange"), input: nonmonetaryExchangeInputSchema }),
  z.strictObject({
    kind: z.literal("fxStatementTranslation"),
    input: fxStatementTranslationInputSchema,
  }),
  z.strictObject({ kind: z.literal("heldForSale"), input: heldForSaleInputSchema }),
  z.strictObject({ kind: z.literal("financialLeverage"), input: financialLeverageInputSchema }),
  z.strictObject({ kind: z.literal("subsequentEvents"), input: subsequentEventsInputSchema }),
  z.strictObject({ kind: z.literal("errorCorrection"), input: errorCorrectionInputSchema }),
  z.strictObject({ kind: z.literal("dividendPolicy"), input: dividendPolicyInputSchema }),
  z.strictObject({
    kind: z.literal("accountingPolicyChange"),
    input: accountingPolicyChangeInputSchema,
  }),
  z.strictObject({ kind: z.literal("fundingNeedForecast"), input: fundingNeedForecastInputSchema }),
  z.strictObject({ kind: z.literal("bondValuation"), input: bondValuationInputSchema }),
  z.strictObject({ kind: z.literal("stockValuation"), input: stockValuationInputSchema }),
  z.strictObject({ kind: z.literal("enterpriseValuation"), input: enterpriseValuationInputSchema }),
  z.strictObject({ kind: z.literal("productPricing"), input: productPricingInputSchema }),
  z.strictObject({ kind: z.literal("lessorLease"), input: lessorLeaseInputSchema }),
  z.strictObject({ kind: z.literal("leaseOrBuy"), input: leaseOrBuyInputSchema }),
  z.strictObject({ kind: z.literal("optionValuation"), input: optionValuationInputSchema }),
  z.strictObject({ kind: z.literal("businessCombination"), input: businessCombinationInputSchema }),
  z.strictObject({ kind: z.literal("sustainableGrowth"), input: sustainableGrowthInputSchema }),
  z.strictObject({ kind: z.literal("shortTermFinancing"), input: shortTermFinancingInputSchema }),
  z.strictObject({
    kind: z.literal("fairValueMeasurement"),
    input: fairValueMeasurementInputSchema,
  }),
  z.strictObject({ kind: z.literal("portfolioRisk"), input: portfolioRiskInputSchema }),
  z.strictObject({ kind: z.literal("definedBenefitPlan"), input: definedBenefitPlanInputSchema }),
  z.strictObject({ kind: z.literal("convertibleBond"), input: convertibleBondInputSchema }),
  z.strictObject({
    kind: z.literal("equityMethodTransition"),
    input: equityMethodTransitionInputSchema,
  }),
  z.strictObject({ kind: z.literal("projectSensitivity"), input: projectSensitivityInputSchema }),
  z.strictObject({ kind: z.literal("saleLeaseback"), input: saleLeasebackInputSchema }),
  z.strictObject({
    kind: z.literal("managerialStatementAnalysis"),
    input: managerialStatementAnalysisInputSchema,
  }),
  z.strictObject({
    kind: z.literal("variableConsideration"),
    input: variableConsiderationInputSchema,
  }),
  z.strictObject({
    kind: z.literal("workingCapitalFinancing"),
    input: workingCapitalFinancingInputSchema,
  }),
  z.strictObject({
    kind: z.literal("customerLoyaltyPoints"),
    input: customerLoyaltyPointsInputSchema,
  }),
  z.strictObject({
    kind: z.literal("safetyStock"),
    input: safetyStockInputSchema,
  }),
  z.strictObject({
    kind: z.literal("salesWithRightOfReturn"),
    input: salesWithRightOfReturnInputSchema,
  }),
  z.strictObject({
    kind: z.literal("gradualSupply"),
    input: gradualSupplyInputSchema,
  }),
  z.strictObject({
    kind: z.literal("contractCosts"),
    input: contractCostsInputSchema,
  }),
  z.strictObject({
    kind: z.literal("unequalLifeProjects"),
    input: unequalLifeProjectsInputSchema,
  }),
  z.strictObject({
    kind: z.literal("significantFinancing"),
    input: significantFinancingInputSchema,
  }),
  z.strictObject({
    kind: z.literal("capitalStructure"),
    input: capitalStructureInputSchema,
  }),
] as const;
const strictKinds: ReadonlySet<string> = new Set(
  strictScopes.map((scope) => scope.shape.kind.value),
);
const otherScopes = aiInterpretScopeSchema.options.filter(
  (option) => !strictKinds.has(option.shape.kind.value),
);
export const aiInterpretServerScopeSchema = z.discriminatedUnion("kind", [
  ...strictScopes,
  ...otherScopes,
]);
export const aiInterpretServerRequestSchema = aiInterpretRequestSchema.extend({
  scope: aiInterpretServerScopeSchema,
});
export type AiInterpretServerRequestDto = z.infer<typeof aiInterpretServerRequestSchema>;
