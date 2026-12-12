// AUDIT-08 (D1158): the D990 length guard's cases for MA-8 to MA-13's claims. Each claim value's
// counterexample, then the same sample widened as far as its claim value allows (rule 31).
import {
  calculateInvestmentCenter,
  calculateKeepOrDrop,
  calculateMakeOrBuy,
  calculateProcessCosting,
  calculateProductMix,
  calculateSpecialOrder,
} from "@erp/core/application";
import {
  type InvestmentCenterFigures,
  investmentCenterClaims,
} from "@erp/core/contracts/investment-center";
import { type KeepOrDropFigures, keepOrDropClaims } from "@erp/core/contracts/keep-or-drop";
import { type MakeOrBuyFigures, makeOrBuyClaims } from "@erp/core/contracts/make-or-buy";
import { processCostingClaims } from "@erp/core/contracts/process-costing";
import { type ProductMixFigures, productMixClaims } from "@erp/core/contracts/product-mix";
import { type SpecialOrderFigures, specialOrderClaims } from "@erp/core/contracts/special-order";
import {
  ma8NoUnitsCompleted,
  ma8OpeningNotCompleted,
  ma8ProcessCosting,
  ma9Contrasts,
  ma9SpecialOrder,
  ma11KeepOrDrop,
  ma12Contrasts,
} from "@erp/core/textbook";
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
import {
  makeOrBuySavingEqualsIncome,
  productMixZeroAndNegative,
  productMixZeroOnly,
  specialOrderPriceBelow,
  specialOrderPriceBelowAccepted,
  specialOrderPriceEqual,
} from "../../../core/test/support/audit-12-inputs.ts";
import {
  type AnswerCase,
  calculatorCases,
  investmentCenterBounds,
  type Sample,
} from "./demo-answer-cases-calculators.ts";
import {
  productMixWidest,
  productMixWidestAllMet,
  productMixWidestNotOptimal,
  withZeroMarginLast,
} from "./demo-answer-widest.ts";

/** A claim of valid inputs only: an invalid input has none, so widening never reaches one. */
const ofValid =
  <I>(calculate: (inputs: I) => { readonly status?: string }, claim: (inputs: I) => unknown) =>
  (inputs: I) =>
    calculate(inputs).status === "invalid" ? "invalid" : claim(inputs);

export const processCostingClaim = ofValid(calculateProcessCosting, processCostingClaims);
export const specialOrderClaim = ofValid(calculateSpecialOrder, (inputs) =>
  specialOrderClaims(calculateSpecialOrder(inputs) as SpecialOrderFigures),
);
export const makeOrBuyClaim = ofValid(calculateMakeOrBuy, (inputs) =>
  makeOrBuyClaims(calculateMakeOrBuy(inputs) as MakeOrBuyFigures),
);
export const keepOrDropClaim = ofValid(calculateKeepOrDrop, (inputs) =>
  keepOrDropClaims(calculateKeepOrDrop(inputs) as KeepOrDropFigures),
);
export const productMixClaim = ofValid(calculateProductMix, (inputs) => {
  const result = calculateProductMix(inputs) as ProductMixFigures;
  return result.totals.nextContributionPerHour === null;
});
export const investmentCenterClaim = ofValid(calculateInvestmentCenter, (inputs) => {
  const result = calculateInvestmentCenter(inputs) as InvestmentCenterFigures;
  return [result.decision?.goalConflict, investmentCenterClaims(inputs).projectBreaksEven];
});

export const productMixMarginClaim = ofValid(calculateProductMix, (inputs) => {
  const result = calculateProductMix(inputs) as ProductMixFigures;
  return productMixClaims(result).notPositiveMargins;
});

/** MA-13 at its bounds with a project that earns exactly the required 100.00% on 0.01. */
const investmentCenterBreaksEvenBounds = () => investmentCenterBounds("0.01");

export const audit08AnswerCases: readonly AnswerCase[] = [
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
      ["MA-9 claims, price equals variable cost", specialOrderPriceEqual],
      [
        "MA-9 claims, price equals variable cost, negative margin",
        { ...ma9Contrasts.negativeMargin.inputs, orderPrice: "180.00" },
      ],
      ["MA-9 claims, price below variable cost", specialOrderPriceBelow],
      ["MA-9 claims, price below variable cost, accepted", specialOrderPriceBelowAccepted],
    ],
    specialOrderClaim,
  ),
  ...calculatorCases(
    "makeOrBuy",
    calculateMakeOrBuy,
    [
      ...Object.entries(makeOrBuyGaps).map(
        ([gap, inputs]): Sample => [`MA-10 claims, ${gap}`, inputs],
      ),
      ["MA-10 claims, saving equals income", makeOrBuySavingEqualsIncome],
    ],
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
    "productMix",
    calculateProductMix,
    [
      ["MA-12 claims, zero margin only", productMixZeroOnly],
      ["MA-12 claims, zero and negative margins", productMixZeroAndNegative],
      ["MA-12 at the input bounds, a zero margin", withZeroMarginLast(productMixWidest())],
      ["MA-12 not optimal, a zero margin", withZeroMarginLast(productMixWidestNotOptimal())],
    ],
    productMixMarginClaim,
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
