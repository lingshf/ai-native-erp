import {
  type AiInterpretContext,
  calculateActivityCosting,
  calculateBadDebtAllowance,
  calculateBankReconciliation,
  calculateCapitalBudget,
  calculateCvp,
  calculateDeferredTax,
  calculateFlexibleBudget,
  flexibleBudgetClaims,
  type FlexibleBudgetInputs,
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
import { shownVariances, type StandardCostInputs, standardCostVariances } from "@erp/core/domain";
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
  ma2Rounding,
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
  deferredTaxOffsetBounds,
  jobCostingBounds,
  productMixWidest,
  productMixWidestNoneRanked,
  productMixWidestNotOptimal,
  widest,
} from "./demo-answer-widest.ts";
import { structuralBound } from "./flexible-budget-bound.ts";
import { demoInterpretAnswer } from "../../src/demo-ai-interpret.ts";
import {
  capAlreadyFull,
  capExact,
  constantPrice,
  noImpairment,
  noIssue,
  noItemsBalanced,
  offsetZero,
  sameSideOffset,
  singleBucket,
  zeroCostNegativeNrv,
} from "./audit-10-counterexamples.ts";
import { fa11SignGroup, fa11SignGroupOf } from "../../../core/test/support/fa11-sign-inputs.ts";

// AI-LEN-01 (D990): the calculator scopes' cases for the demo answer length guard. Each textbook
// sample and contrast as it is, then — when its calculator accepts it — the same sample with
// every field widened to the longest value the calculator still accepts (`widest`). A sample may
// name a phrase of its zh answer (AUDIT-10, D1159): its widest variant must keep it, so the
// sentence of that branch is measured at its widest too.
export type AnswerCase = { readonly name: string; readonly context: AiInterpretContext };
export type Sample = readonly [name: string, inputs: unknown, keeps?: string];
type Calculate = (inputs: never) => { readonly status?: string };
export type Claim = (inputs: never) => unknown;

const contrasts = (id: string, table: Record<string, { readonly inputs: unknown }>): Sample[] =>
  Object.entries(table).map(([name, { inputs }]) => [`${id} ${name}`, inputs]);

const context = (scope: string, inputs: unknown, result: unknown) =>
  ({ scope, teaching: true, language: "zh", inputs, result }) as AiInterpretContext;

/**
 * With `claim` (AUDIT-08, D1158), the widened sample must keep the sample's claim value, so the
 * sentence that value selects is measured at its widest rather than lost to another branch.
 */
export function calculatorCases(
  scope: string,
  calculate: Calculate,
  samples: Sample[],
  claim?: Claim,
): AnswerCase[] {
  const run = calculate as (inputs: unknown) => { readonly status?: string };
  const claimOf = (inputs: unknown) =>
    JSON.stringify((claim as ((inputs: unknown) => unknown) | undefined)?.(inputs));
  return samples.flatMap(([name, inputs, keeps]) => {
    const sameClaim = claimOf(inputs);
    const accepts = (candidate: unknown) => {
      const result = run(candidate);
      if (result.status === "invalid" || claimOf(candidate) !== sameClaim) return false;
      return !keeps || demoInterpretAnswer(context(scope, candidate, result)).includes(keeps);
    };
    const own = { name, context: context(scope, inputs, run(inputs)) };
    if (!accepts(inputs)) return [own];
    const wide = widest(inputs, accepts);
    return [own, { name: `${name} widest`, context: context(scope, wide, run(wide)) }];
  });
}

/** D1157: an upper bound — MA-5 widened, with every rounding note appended to its verdicts. */
function flexibleBudgetEveryNote(): AnswerCase {
  const accepts = (inputs: unknown) =>
    calculateFlexibleBudget(inputs as FlexibleBudgetInputs).status !== "invalid";
  const inputs = widest(ma5FlexibleBudget.inputs, accepts) as FlexibleBudgetInputs;
  return withEveryNote("MA-5 widest, every note", inputs);
}

/** MA-5 calculated from `inputs`, with every rounding note appended to its verdicts. */
function withEveryNote(name: string, inputs: FlexibleBudgetInputs): AnswerCase {
  const result = calculateFlexibleBudget(inputs);
  if (result.status !== "result") throw new Error(`${name} must calculate`);
  const noted = <T extends object>(variance: T) => ({ ...variance, roundingNote: true });
  const { rows, overhead } = result;
  const everyNote = {
    ...result,
    rows: rows.map((row) => ({
      ...row,
      flexibleVariance: noted(row.flexibleVariance),
      volumeVariance: noted(row.volumeVariance),
    })),
    overhead: {
      ...overhead,
      total: noted(overhead.total),
      variances: overhead.variances.map(noted),
    },
  };
  return { name, context: context("flexibleBudget", inputs, everyNote) };
}

const ma5 = ma5FlexibleBudget.inputs as FlexibleBudgetInputs;

/**
 * AI-LEN-02 (D1162): the sample with every quoted amount at its widest (`structuralBound`); its
 * inputs keep both reasons null, so the answer ends in the longest closing sentence.
 */
function flexibleBudgetStructuralBound(): AnswerCase {
  const result = calculateFlexibleBudget(ma5);
  if (result.status !== "result") throw new Error("MA-5 must calculate");
  return {
    name: "MA-5 structural bound",
    context: context("flexibleBudget", ma5, structuralBound(result)),
  };
}
const noFixedBudget = { fixedOverheadBudget: "0", actualFixedOverhead: "0" };
const noVariableRate = { variableOverheadRate: "0", actualVariableOverhead: "0" };
const unitsAsBudgeted = { actualUnits: "1200" };

/** AUDIT-12 (D1161) MA5-2: one MA-5 variant for each of the eight combinations with a reason. */
const flexibleBudgetReasons: Sample[] = [
  ["MA-5 noFixedOverhead", { ...ma5, ...noFixedBudget }],
  ["MA-5 noFixedOverhead + noVariableRate", { ...ma5, ...noFixedBudget, ...noVariableRate }],
  ["MA-5 noFixedOverhead + hoursAsStandard", { ...ma5, ...noFixedBudget, actualHours: "500" }],
  ["MA-5 volumeAsBudgeted", { ...ma5, ...unitsAsBudgeted }],
  ["MA-5 volumeAsBudgeted + noVariableRate", { ...ma5, ...unitsAsBudgeted, ...noVariableRate }],
  ["MA-5 volumeAsBudgeted + hoursAsStandard", { ...ma5, ...unitsAsBudgeted, actualHours: "600" }],
  ["MA-5 noVariableRate", { ...ma5, ...noVariableRate }],
  ["MA-5 hoursAsStandard", { ...ma5, actualHours: "500" }],
];

/** AUDIT-12 (D1161): the reviewer's asymmetric wide input (null / hoursAsStandard), as it is. */
const flexibleBudgetAsymmetricWide: FlexibleBudgetInputs = {
  budgetUnits: "1",
  actualUnits: "1000000000000",
  standardPrice: "800000000.00",
  actualPrice: "999999999999.99",
  standardMaterialPerUnit: "999999999999.99",
  standardLaborPerUnit: "0.00",
  standardHoursPerUnit: "1",
  variableOverheadRate: "1000000000000",
  fixedOverheadBudget: "999999999999.99",
  actualMaterial: "1000000000000",
  actualLabor: "800000000.00",
  actualHours: "1000000000000",
  actualVariableOverhead: "0.00",
  actualFixedOverhead: "0.00",
};

/**
 * AUDIT-12 (D1161) MA5-2: each reason widened with its claims kept, then the same widened input
 * with every rounding note; the asymmetric wide input is measured unwidened, with and without.
 */
function flexibleBudgetReasonCases(): AnswerCase[] {
  const reasonCases = calculatorCases(
    "flexibleBudget",
    calculateFlexibleBudget,
    flexibleBudgetReasons,
    flexibleBudgetClaims,
  );
  const widened = reasonCases.filter((answer) => answer.name.endsWith(" widest"));
  const asymmetric = flexibleBudgetAsymmetricWide;
  return [
    ...reasonCases,
    ...widened.map((answer) =>
      withEveryNote(
        `${answer.name}, every note`,
        (answer.context as { inputs: FlexibleBudgetInputs }).inputs,
      ),
    ),
    {
      name: "MA-5 asymmetric wide",
      context: context("flexibleBudget", asymmetric, calculateFlexibleBudget(asymmetric)),
    },
    withEveryNote("MA-5 asymmetric wide, every note", asymmetric),
  ];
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
    variances: shownVariances(inputs, variances, scale),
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
  const wide = varianceContext(widest(inputs, accepts));
  if (!("variances" in wide)) throw new Error("the variance context lists its variances");
  const notedVariances = wide.variances.map((item) => ({ ...item, roundingNote: true }));
  return [
    { name: "MA-2", context: varianceContext(inputs) },
    { name: "MA-2 rounding", context: varianceContext(ma2Rounding.inputs) },
    { name: "MA-2 widest", context: wide },
    // D1157: an upper bound — the widest amounts with every rounding note appended.
    { name: "MA-2 widest, every note", context: { ...wide, variances: notedVariances } },
  ];
}

/** Every field at a bound; the sign of the centre's income sets the conflict's direction. */
export const investmentCenterBounds = (projectIncome: string, sign = "") => ({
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
export const calculatorAnswerCases: readonly AnswerCase[] = [
  ...calculatorCases("activityCosting", calculateActivityCosting, [
    ["MA-7", ma7ActivityCosting.inputs],
    // The 10 × 10 tables of longest names (D933 ⑦), as the HTTP guard sends them.
    ["MA-7 longest names", activityCostingLongest()],
  ]),
  ...calculatorCases("bankReconciliation", calculateBankReconciliation, [
    ["FA-6", fa6BankReconciliation.inputs],
    ["FA-6 unbalanced", fa6Unbalanced.inputs],
    ["FA-6 no items, balanced", noItemsBalanced, "本期没有未达账项"],
  ]),
  ...calculatorCases("processCosting", calculateProcessCosting, [
    ["MA-8", ma8ProcessCosting.inputs],
    ["MA-8 opening not completed", ma8OpeningNotCompleted.inputs],
    ["MA-8 no units completed", ma8NoUnitsCompleted.inputs],
  ]),
  ...calculatorCases("badDebtAllowance", calculateBadDebtAllowance, [
    ["FA-7", fa7BadDebtAllowance.inputs],
    ...contrasts("FA-7", fa7Contrasts),
    ["FA-7 no receivables", fa7Contrasts.noReceivables.inputs, "没有应收款项"],
    ["FA-7 single bucket", singleBucket, "本例只有一个账龄档"],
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
    ["FA-8 no issue", noIssue, "本月没有发出"],
    ["FA-8 constant price", constantPrice, "三种方法的发出成本相等"],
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
  ...calculatorCases("inventoryWriteDown", calculateInventoryWriteDown, [
    ["FA-9", fa9InventoryWriteDown.inputs],
    ...contrasts("FA-9", fa9Contrasts),
    ["FA-9 allowance above cost", fa9AllowanceAboveCost.inputs],
    ["FA-9 no impairment", noImpairment, "没有应计提的存货跌价准备"],
    ["FA-9 zero cost, negative value", zeroCostNegativeNrv, "没有应计提的存货跌价准备"],
  ]),
  ...calculatorCases("profitAppropriation", calculateProfitAppropriation, [
    ["FA-10", fa10ProfitAppropriation.inputs],
    ...contrasts("FA-10", fa10Contrasts),
    ["FA-10 cap exactly reached", capExact, "恰好达到累计上限"],
    ["FA-10 cap already full", capAlreadyFull],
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
    ["FA-11 same-side offset", sameSideOffset, "期初、期末合计分别相等"],
    ["FA-11 offset to zero", offsetZero, "本期都增加"],
    ["FA-11 at the input bounds, offset to zero", deferredTaxOffsetBounds(), "本期都减少"],
  ]),
  // FA11-SIGN (D1172): the direction groups no FA-11 case above starts in, each widened within it.
  ...calculatorCases(
    "deferredTax",
    calculateDeferredTax,
    [1, 3, 4, 5, 9, 10].map(fa11SignGroup).map(({ name, inputs }): Sample => [name, inputs]),
    fa11SignGroupOf,
  ),
  ...calculatorCases("jobCosting", calculateJobCosting, [
    ["MA-15", ma15JobCosting.inputs],
    ...contrasts("MA-15", ma15Contrasts),
    ["MA-15 at the input bounds", jobCostingBounds()],
  ]),
  ...calculatorCases(
    "flexibleBudget",
    calculateFlexibleBudget,
    [["MA-5", ma5FlexibleBudget.inputs]],
    flexibleBudgetClaims,
  ),
  flexibleBudgetStructuralBound(),
  flexibleBudgetEveryNote(),
  ...flexibleBudgetReasonCases(),
  ...calculatorCases("capitalBudget", calculateCapitalBudget, [
    ["MA-6", ma6CapitalBudgeting.inputs],
  ]),
  ...calculatorCases("cvp", calculateCvp, [["MA-1", ma1Cvp.inputs]]),
  ...varianceCases(),
];
