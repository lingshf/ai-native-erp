import { fixed } from "./exact-decimal.ts";
import { type HeldForSaleClaims, heldForSaleClaims } from "./held-for-sale-claims.ts";
import type { HeldForSaleUnits } from "./held-for-sale-fields.ts";

// FAMA-64 (D1256 ③): FA-33's exact calculation (CAS 42). Amounts are whole cents, all BigInt like
// FA-31 although every figure stays within ±999,999,999.99: only additions, subtractions and
// comparisons, no rounding. The impairment recognised before classification enters the carrying
// amount only and is never reversed.

export type HeldForSaleRuleCode =
  | "book_value_negative"
  | "classification_net_negative"
  | "closing_net_negative";
/** A whole-set rule is broken: the issues in their fixed order, each without a field. */
export interface HeldForSaleInvalid {
  readonly status: "invalid";
  readonly issues: readonly { readonly path: readonly []; readonly code: HeldForSaleRuleCode }[];
}

/** Every shown figure as a decimal string, none negative, and the claims. */
export interface HeldForSaleFigures {
  readonly status: "calculated";
  /** The carrying amount before classification: cost − depreciation − earlier impairment. */
  readonly bookValue: string;
  /** Fair value less costs to sell at classification. */
  readonly classificationNet: string;
  readonly classificationImpairment: string;
  readonly carryingAmountAfterClassification: string;
  /** Fair value less costs to sell at the reporting date. */
  readonly closingNet: string;
  readonly closingImpairment: string;
  readonly reversal: string;
  /** The part of an increase above the classification-date carrying amount, not recognised. */
  readonly unrecognisedIncrease: string;
  readonly closingCarryingAmount: string;
  /** The allowance's closing balance: the impairment since classification less the reversal. */
  readonly impairmentAllowance: string;
  readonly claims: HeldForSaleClaims;
}

/** The whole-set rules in order; equality is allowed in each. */
export function heldForSaleRuleCodes(units: HeldForSaleUnits): HeldForSaleRuleCode[] {
  const codes: HeldForSaleRuleCode[] = [];
  if (units.accumulatedDepreciation + units.priorImpairment > units.cost)
    codes.push("book_value_negative");
  if (units.classificationCostsToSell > units.classificationFairValue)
    codes.push("classification_net_negative");
  if (units.closingCostsToSell > units.closingFairValue) codes.push("closing_net_negative");
  return codes;
}

const min = (a: bigint, b: bigint) => (a < b ? a : b);
const max = (a: bigint, b: bigint) => (a > b ? a : b);

/** The lower of the carrying amount and the net amount at classification. */
export function measuredAtClassification(units: HeldForSaleUnits) {
  const bookValue = units.cost - units.accumulatedDepreciation - units.priorImpairment;
  const net = units.classificationFairValue - units.classificationCostsToSell;
  return { bookValue, net, impairment: max(bookValue - net, 0n), carrying: min(bookValue, net) };
}

/** The reporting date: a further write-down, or a reversal within the impairment since then. */
export function remeasuredAtClosing(
  carrying: bigint,
  classificationImpairment: bigint,
  net: bigint,
) {
  const change = net - carrying;
  const impairment = change < 0n ? -change : 0n;
  const reversal = change > 0n ? min(change, classificationImpairment) : 0n;
  const unrecognised = change > 0n ? change - reversal : 0n;
  return { change, impairment, reversal, unrecognised, carrying: carrying - impairment + reversal };
}

const yuan = (cents: bigint) => fixed(cents, 2);

/** FA-33's figures and claims from a valid input that meets the whole-set rules. */
export function heldForSaleFigures(units: HeldForSaleUnits): HeldForSaleFigures {
  const classified = measuredAtClassification(units);
  const closingNet = units.closingFairValue - units.closingCostsToSell;
  const closing = remeasuredAtClosing(classified.carrying, classified.impairment, closingNet);
  return {
    status: "calculated",
    bookValue: yuan(classified.bookValue),
    classificationNet: yuan(classified.net),
    classificationImpairment: yuan(classified.impairment),
    carryingAmountAfterClassification: yuan(classified.carrying),
    closingNet: yuan(closingNet),
    closingImpairment: yuan(closing.impairment),
    reversal: yuan(closing.reversal),
    unrecognisedIncrease: yuan(closing.unrecognised),
    closingCarryingAmount: yuan(closing.carrying),
    impairmentAllowance: yuan(classified.bookValue - closing.carrying),
    claims: heldForSaleClaims({
      classificationImpairment: classified.impairment,
      closingChange: closing.change,
      unrecognisedIncrease: closing.unrecognised,
    }),
  };
}
