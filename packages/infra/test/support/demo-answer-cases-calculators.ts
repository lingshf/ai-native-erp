import {
  type AiInterpretContext,
  calculateActivityCosting,
  calculateBadDebtAllowance,
  calculateBankReconciliation,
  calculateCapitalBudget,
  calculateCvp,
  calculateDeferredTax,
  calculateFlexibleBudget,
  calculateInvestmentCenter,
  calculateInventoryCosting,
  calculateInventoryWriteDown,
  calculateJobCosting,
  calculateKeepOrDrop,
  calculateMakeOrBuy,
  calculateProcessCosting,
  calculateProductMix,
  calculateProfitAppropriation,
  calculateSpecialOrder,
  calculateTransferPricing,
} from "@erp/core/application";
import {
  minorDecimal,
  type StandardCostInputs,
  standardCostVariances,
  varianceKinds,
  varianceVerdict,
} from "@erp/core/domain";
import {
  type InvestmentCenterFigures,
  investmentCenterClaims,
} from "@erp/core/contracts/investment-center";
import { type KeepOrDropFigures, keepOrDropClaims } from "@erp/core/contracts/keep-or-drop";
import { type MakeOrBuyFigures, makeOrBuyClaims } from "@erp/core/contracts/make-or-buy";
import { processCostingClaims } from "@erp/core/contracts/process-costing";
import type { ProductMixFigures } from "@erp/core/contracts/product-mix";
import { type SpecialOrderFigures, specialOrderClaims } from "@erp/core/contracts/special-order";
import {
  fa6BankReconciliation,
  fa6Unbalanced,
  fa7BadDebtAllowance,
  fa7Contrasts,
  fa8Contrasts,
  fa8InventoryCosting,
  fa8OverIssue,
  fa9AllowanceAboveCost,
  fa9Contrasts,
  fa9InventoryWriteDown,
  fa10Contrasts,
  fa10ProfitAppropriation,
  fa11Contrasts,
  fa11DeferredTax,
  ma1Cvp,
  ma2StandardCost,
  ma5FlexibleBudget,
  ma6CapitalBudgeting,
  ma7ActivityCosting,
  ma8NoUnitsCompleted,
  ma8OpeningNotCompleted,
  ma8ProcessCosting,
  ma9Contrasts,
  ma9SpecialOrder,
  ma10Contrasts,
  ma10MakeOrBuy,
  ma11Contrasts,
  ma11KeepOrDrop,
  ma12Contrasts,
  ma12ProductMix,
  ma13Contrasts,
  ma13InvestmentCenter,
  ma14Contrasts,
  ma14TransferPricing,
  ma15Contrasts,
  ma15JobCosting,
} from "@erp/core/textbook";
import {
  activityCostingLongest,
  deferredTaxBounds,
  jobCostingBounds,
  productMixWidest,
  productMixWidestNoneRanked,
  productMixWidestAllMet,
  productMixWidestNotOptimal,
  widest,
} from "./demo-answer-widest.ts";
import {
  investmentCenterBreaksEven,
  investmentCenterRoundsToZero,
  keepOrDropBreakEven,
  keepOrDropNoAllocation,
  makeOrBuyGaps,
  processCostingElementsCancel,
  processCostingExactTie,
  processCostingNoOpening,
  processCostingRoundedTie,
  productMixExactCapacity,
  specialOrderZeroOpportunity,
} from "../../../core/test/support/audit-08-inputs.ts";

// AI-LEN-01 (D990): the calculator scopes' cases for the demo answer length guard. Each textbook
// sample and contrast as it is, then — when its calculator accepts it — the same sample with
// every field widened to the longest value the calculator still accepts (`widest`).
export type AnswerCase = { readonly name: string; readonly context: AiInterpretContext };
type Sample = readonly [name: string, inputs: unknown];
type Calculate = (inputs: never) => { readonly status?: string };
type Claim = (inputs: never) => unknown;

const contrasts = (id: string, table: Record<string, { readonly inputs: unknown }>): Sample[] =>
  Object.entries(table).map(([name, { inputs }]) => [`${id} ${name}`, inputs]);

const context = (scope: string, inputs: unknown, result: unknown) =>
  ({ scope, teaching: true, language: "zh", inputs, result }) as AiInterpretContext;

/**
 * With `claim` (AUDIT-08, D1158), the widened sample must keep the sample's claim value, so the
 * sentence that value selects is measured at its widest rather than lost to another branch.
 */
function calculatorCases(
  scope: string,
  calculate: Calculate,
  samples: Sample[],
  claim?: Claim,
): AnswerCase[] {
  const run = calculate as (inputs: unknown) => { readonly status?: string };
  const claimOf = (inputs: unknown) =>
    JSON.stringify((claim as ((inputs: unknown) => unknown) | undefined)?.(inputs));
  return samples.flatMap(([name, inputs]) => {
    const own = { name, context: context(scope, inputs, run(inputs)) };
    const sameClaim = claimOf(inputs);
    const accepts = (wider: unknown) =>
      run(wider).status !== "invalid" && claimOf(wider) === sameClaim;
    if (run(inputs).status === "invalid") return [own];
    const wide = widest(inputs, accepts);
    return [own, { name: `${name} widest`, context: context(scope, wide, run(wide)) }];
  });
}

/** The variance context as `readVarianceContext` builds it, at the largest company scale (4). */
function varianceContext(inputs: StandardCostInputs): AiInterpretContext {
  const scale = 4;
  const { variances } = standardCostVariances(inputs, scale);
  const { units, standardQuantity, standardPrice, standardHours, standardRate } = inputs;
  const { actualQuantity, actualPrice, actualHours, actualRate } = inputs;
  return {
    scope: "variance",
    teaching: true,
    language: "zh",
    units,
    card: { standardQuantity, standardPrice, standardHours, standardRate },
    actual: { actualQuantity, actualPrice, actualHours, actualRate },
    variances: varianceKinds.map((kind) => ({
      kind,
      amount: minorDecimal(variances[kind], scale),
      verdict: varianceVerdict(variances[kind]),
    })),
  };
}

function varianceCases(): AnswerCase[] {
  const accepts = (inputs: StandardCostInputs) => {
    try {
      standardCostVariances(inputs, 4);
      return true;
    } catch {
      return false;
    }
  };
  const inputs = ma2StandardCost.inputs;
  return [
    { name: "MA-2", context: varianceContext(inputs) },
    { name: "MA-2 widest", context: varianceContext(widest(inputs, accepts)) },
  ];
}

/** Every field at a bound; the sign of the centre's income sets the conflict's direction. */
const investmentCenterBounds = (projectIncome: string, sign = "") => ({
  sales: "0.01",
  operatingIncome: `${sign}1000000000000.00`,
  averageAssets: "0.01",
  requiredRate: "100.00",
  projectInvestment: "0.01",
  projectIncome,
});

/** Every field at a bound; a buyer price below the market price leaves both refusing in conflict. */
const transferPricingBounds = (idleCapacity: string, buyerOutsidePrice: string) => ({
  quantity: "1000000000",
  idleCapacity,
  marketPrice: "1000000000.00",
  variableCost: "0.01",
  fixedCostPerUnit: "1000000000.00",
  markupRate: "1000.00",
  buyerOutsidePrice,
});
/** A claim of valid inputs only: an invalid input has none, so widening never reaches one. */
const ofValid =
  <I>(calculate: (inputs: I) => { readonly status?: string }, claim: (inputs: I) => unknown) =>
  (inputs: I) =>
    calculate(inputs).status === "invalid" ? "invalid" : claim(inputs);

const processCostingClaim = ofValid(calculateProcessCosting, processCostingClaims);
const specialOrderClaim = ofValid(calculateSpecialOrder, (inputs) =>
  specialOrderClaims(calculateSpecialOrder(inputs) as SpecialOrderFigures),
);
const makeOrBuyClaim = ofValid(calculateMakeOrBuy, (inputs) =>
  makeOrBuyClaims(calculateMakeOrBuy(inputs) as MakeOrBuyFigures),
);
const keepOrDropClaim = ofValid(calculateKeepOrDrop, (inputs) =>
  keepOrDropClaims(calculateKeepOrDrop(inputs) as KeepOrDropFigures),
);
const productMixClaim = ofValid(calculateProductMix, (inputs) => {
  const result = calculateProductMix(inputs) as ProductMixFigures;
  return result.totals.nextContributionPerHour === null;
});
const investmentCenterClaim = ofValid(calculateInvestmentCenter, (inputs) => {
  const result = calculateInvestmentCenter(inputs) as InvestmentCenterFigures;
  return [result.decision?.goalConflict, investmentCenterClaims(inputs).projectBreaksEven];
});

/** MA-13 at its bounds with a project that earns exactly the required 100.00% on 0.01. */
const investmentCenterBreaksEvenBounds = () => investmentCenterBounds("0.01");

/**
 * AUDIT-08 (D1158): each MA-8 to MA-13 counterexample widened as far as its claim value allows,
 * so the sentence that value selects is measured at its widest (rule 31).
 */
const audit08Cases = (): AnswerCase[] => [
  ...calculatorCases(
    "processCosting",
    calculateProcessCosting,
    [
      ["MA-8 claims", ma8ProcessCosting.inputs],
      ["MA-8 claims, opening not completed", ma8OpeningNotCompleted.inputs],
      ["MA-8 claims, no units completed", ma8NoUnitsCompleted.inputs],
      ["MA-8 claims, no opening work", processCostingNoOpening],
      ["MA-8 claims, exact tie", processCostingExactTie],
      ["MA-8 claims, cost elements cancel", processCostingElementsCancel],
      ["MA-8 claims, rounded tie", processCostingRoundedTie],
    ],
    processCostingClaim,
  ),
  ...calculatorCases(
    "specialOrder",
    calculateSpecialOrder,
    [
      ["MA-9 claims", ma9SpecialOrder.inputs],
      ["MA-9 claims, zero opportunity cost", specialOrderZeroOpportunity],
      ["MA-9 claims, negative margin", ma9Contrasts.negativeMargin.inputs],
    ],
    specialOrderClaim,
  ),
  ...calculatorCases(
    "makeOrBuy",
    calculateMakeOrBuy,
    Object.entries(makeOrBuyGaps).map(([gap, inputs]): Sample => [`MA-10 claims, ${gap}`, inputs]),
    makeOrBuyClaim,
  ),
  ...calculatorCases(
    "keepOrDrop",
    calculateKeepOrDrop,
    [
      ["MA-11 claims", ma11KeepOrDrop.inputs],
      ["MA-11 claims, nothing allocated", keepOrDropNoAllocation],
      ["MA-11 claims, break even", keepOrDropBreakEven],
    ],
    keepOrDropClaim,
  ),
  ...calculatorCases(
    "productMix",
    calculateProductMix,
    [
      ["MA-12 claims, all demand met", ma12Contrasts.allDemandMet.inputs],
      ["MA-12 claims, exact capacity", productMixExactCapacity],
      ["MA-12 at the input bounds, all demand met", productMixWidestAllMet()],
    ],
    productMixClaim,
  ),
  ...calculatorCases(
    "investmentCenter",
    calculateInvestmentCenter,
    [
      ["MA-13 claims, breaks even", investmentCenterBreaksEven],
      ["MA-13 claims, rounds to zero", investmentCenterRoundsToZero],
      ["MA-13 at the input bounds, breaks even", investmentCenterBreaksEvenBounds()],
    ],
    investmentCenterClaim,
  ),
];

export const calculatorAnswerCases: readonly AnswerCase[] = [
  ...calculatorCases("activityCosting", calculateActivityCosting, [
    ["MA-7", ma7ActivityCosting.inputs],
    // The 10 × 10 tables of longest names (D933 ⑦), as the HTTP guard sends them.
    ["MA-7 longest names", activityCostingLongest()],
  ]),
  ...calculatorCases("bankReconciliation", calculateBankReconciliation, [
    ["FA-6", fa6BankReconciliation.inputs],
    ["FA-6 unbalanced", fa6Unbalanced.inputs],
  ]),
  ...calculatorCases("processCosting", calculateProcessCosting, [
    ["MA-8", ma8ProcessCosting.inputs],
    ["MA-8 opening not completed", ma8OpeningNotCompleted.inputs],
    ["MA-8 no units completed", ma8NoUnitsCompleted.inputs],
  ]),
  ...calculatorCases("badDebtAllowance", calculateBadDebtAllowance, [
    ["FA-7", fa7BadDebtAllowance.inputs],
    ...contrasts("FA-7", fa7Contrasts),
  ]),
  ...calculatorCases("specialOrder", calculateSpecialOrder, [
    ["MA-9", ma9SpecialOrder.inputs],
    ...contrasts("MA-9", ma9Contrasts),
  ]),
  ...calculatorCases("inventoryCosting", calculateInventoryCosting, [
    ["FA-8", fa8InventoryCosting.inputs],
    ...contrasts("FA-8", fa8Contrasts),
    // The largest figures the inventoryCosting contract accepts (D900): 21-digit amounts.
    [
      "FA-8 at the input bounds",
      {
        ...fa8InventoryCosting.inputs,
        openingQuantity: "1000000000",
        openingUnitCost: "1000000000000.00",
      },
    ],
    ["FA-8 over issue", fa8OverIssue],
  ]),
  ...calculatorCases("makeOrBuy", calculateMakeOrBuy, [
    ["MA-10", ma10MakeOrBuy.inputs],
    ...contrasts("MA-10", ma10Contrasts),
  ]),
  ...calculatorCases("keepOrDrop", calculateKeepOrDrop, [
    ["MA-11", ma11KeepOrDrop.inputs],
    ...contrasts("MA-11", ma11Contrasts),
  ]),
  ...calculatorCases("productMix", calculateProductMix, [
    ["MA-12", ma12ProductMix.inputs],
    ...contrasts("MA-12", ma12Contrasts),
    // 8 rows of 40-unit labels at the field limits, two not produced; then a negative difference;
    // then none with a positive unit contribution.
    ["MA-12 at the input bounds", productMixWidest()],
    ["MA-12 at the input bounds, not optimal", productMixWidestNotOptimal()],
    ["MA-12 at the input bounds, none ranked", productMixWidestNoneRanked()],
  ]),
  ...audit08Cases(),
  ...calculatorCases("inventoryWriteDown", calculateInventoryWriteDown, [
    ["FA-9", fa9InventoryWriteDown.inputs],
    ...contrasts("FA-9", fa9Contrasts),
    ["FA-9 allowance above cost", fa9AllowanceAboveCost.inputs],
  ]),
  ...calculatorCases("profitAppropriation", calculateProfitAppropriation, [
    ["FA-10", fa10ProfitAppropriation.inputs],
    ...contrasts("FA-10", fa10Contrasts),
  ]),
  ...calculatorCases("investmentCenter", calculateInvestmentCenter, [
    ["MA-13", ma13InvestmentCenter.inputs],
    ...contrasts("MA-13", ma13Contrasts),
    // The longest figures with a project in conflict each way: a centre of 0.01 assets turns
    // 10^12 of income into a 17-digit percentage.
    ["MA-13 at the input bounds, conflict", investmentCenterBounds("999999999999.99")],
    ["MA-13 at the input bounds, reverse conflict", investmentCenterBounds("0.00", "-")],
  ]),
  ...calculatorCases("transferPricing", calculateTransferPricing, [
    ["MA-14", ma14TransferPricing.inputs],
    ...contrasts("MA-14", ma14Contrasts),
    // 19-digit profit changes: market and cost-plus both refused while the company gains (as
    // case 8); then no range at all, the lowest price far above the highest.
    ["MA-14 at the input bounds, conflict", transferPricingBounds("1000000000", "999999999.99")],
    ["MA-14 at the input bounds, no range", transferPricingBounds("0", "0.01")],
  ]),
  ...calculatorCases("deferredTax", calculateDeferredTax, [
    ["FA-11", fa11DeferredTax.inputs],
    ...contrasts("FA-11", fa11Contrasts),
    ["FA-11 at the input bounds", deferredTaxBounds()],
  ]),
  ...calculatorCases("jobCosting", calculateJobCosting, [
    ["MA-15", ma15JobCosting.inputs],
    ...contrasts("MA-15", ma15Contrasts),
    ["MA-15 at the input bounds", jobCostingBounds()],
  ]),
  ...calculatorCases("flexibleBudget", calculateFlexibleBudget, [
    ["MA-5", ma5FlexibleBudget.inputs],
  ]),
  ...calculatorCases("capitalBudget", calculateCapitalBudget, [
    ["MA-6", ma6CapitalBudgeting.inputs],
  ]),
  ...calculatorCases("cvp", calculateCvp, [["MA-1", ma1Cvp.inputs]]),
  ...varianceCases(),
];
