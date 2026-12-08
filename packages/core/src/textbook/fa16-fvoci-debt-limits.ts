// FA-16 (FAMA-34, D1059): the whole-set refusals (contrast 8 and the rate's upper bound, refused
// side) and contrast 9, every field at its limit, the widest context for the D990 length table.
// Every expected value is a hand-calculated constant (D841); the refusals keep FIN-1's four keys.
import { fa15Refusals, fa15Widest } from "./fa15-debt-investment-limits.ts";
import {
  credit,
  debit,
  disposalOf,
  entry,
  fairValueDown,
  fairValueUp,
  withFairValue,
} from "./fa16-fvoci-debt.ts";
import type {
  FvociDebtEntryExpectation,
  FvociDebtExpectation,
  FvociDebtRefusalCase,
  FvociDebtRowExpectation,
  FvociDebtSampleInputs,
} from "./fvoci-debt-types.ts";

export const fa16Refusals: {
  readonly belowZero: FvociDebtRefusalCase;
  readonly justAboveLimit: FvociDebtRefusalCase;
} = {
  // 8. FAMA-33's contrast 6 sold after one period at 100,000.00: no effective rate exists.
  belowZero: {
    inputs: {
      ...fa15Refusals.belowZero.inputs,
      disposalPeriod: "1",
      fairValues: [],
      disposalPrice: "100000.00",
    },
    expected: fa15Refusals.belowZero.expected,
  },
  // Contrast 7's refused neighbour: a price of 49.99 is below 100 / 2.
  justAboveLimit: {
    inputs: {
      ...fa15Refusals.justAboveLimit.inputs,
      disposalPeriod: "1",
      fairValues: [],
      disposalPrice: "60.00",
    },
    expected: fa15Refusals.justAboveLimit.expected,
  },
};

const MAX = "999999999.99";
const W = fa15Widest.expected;
/** 9. Every field at its limit: 60 periods sold at the end of the last, every fair value MAX. */
export const fa16Widest: {
  readonly inputs: FvociDebtSampleInputs;
  readonly expected: Omit<FvociDebtExpectation, "schedule"> & {
    readonly firstRow: FvociDebtRowExpectation;
    readonly secondChange: string;
    readonly secondAccumulatedOci: string;
    readonly lastRow: FvociDebtRowExpectation;
  };
} = {
  inputs: {
    ...fa15Widest.inputs,
    disposalPeriod: "60",
    fairValues: Array.from({ length: 59 }, () => MAX),
    disposalPrice: MAX,
  },
  expected: {
    status: "ok",
    initialAmount: W.initialAmount,
    interestAdjustment: W.interestAdjustment,
    couponCash: W.couponCash,
    effectiveRatePercent: W.effectiveRatePercent,
    totalInterestIncome: "11000000000.01", // FIN-1's total: d = n
    scheduleRows: 60,
    // MAX − 1,999,668,035.70
    firstRow: withFairValue(W.firstRow, MAX, "-999668035.71", "-999668035.71"),
    secondChange: "365105.61", // A_2 = MAX − 1,999,302,930.09 = −999,302,930.10
    secondAccumulatedOci: "-999302930.10",
    // A_59 = MAX − 1,091,073,726.13 = −91,073,726.14; A_60 = MAX − MAX = 0
    lastRow: withFairValue(W.lastRow, MAX, "91073726.14", "0.00"),
    disposal: disposalOf(60, MAX, MAX, "0.00"),
    entries: widestEntries(),
  },
};

function widestEntries(): FvociDebtEntryExpectation[] {
  return [
    entry(
      "initialRecognition",
      debit("fvociDebtCost", MAX),
      debit("fvociDebtAdjustment", MAX),
      credit("bank", "1999999999.98"),
    ),
    entry(
      "firstInterest",
      debit("interestReceivable", "200000000.00"),
      credit("investmentIncome", "199668035.72"),
      credit("fvociDebtAdjustment", "331964.28"),
    ),
    entry(
      "firstCoupon",
      debit("bank", "200000000.00"),
      credit("interestReceivable", "200000000.00"),
    ),
    fairValueDown("firstFairValueChange", "999668035.71"),
    fairValueUp("disposalFairValueChange", "91073726.14"),
    entry("disposal", debit("bank", MAX), credit("fvociDebtCost", MAX)),
  ];
}
