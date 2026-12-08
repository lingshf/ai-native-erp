// FA-19 (FAMA-37, D1077): contrasts 5, 6 and 10 (refused), 11 (a field issue), 8 and 12 (the
// smallest amounts) and 9 (every field at its widest, for the D990 length table). Every expected
// value is a hand-calculated constant (D841).
import type {
  BondPayableContrast,
  BondPayableExpectation,
  BondPayableRefusalContrast,
  BondPayableRowExpectation,
  BondPayableSampleInputs,
} from "./bond-payable-types.ts";
import { credit, debit, entry, fa19With, row } from "./fa19-bond-payable.ts";

const MAX = "999999999.99";
type Head = Omit<BondPayableExpectation, "schedule" | "entries">;
/** A long schedule's head and the rows a test checks, not all of them. */
interface PartialContrast {
  readonly inputs: BondPayableSampleInputs;
  readonly head: Head;
  readonly rows: readonly BondPayableRowExpectation[];
  readonly entrySteps: readonly string[];
}

export const fa19Refusals: Record<
  "noEquity" | "shareCapitalExceeds" | "splitFails",
  BondPayableRefusalContrast
> = {
  // 5. Proceeds = L: no equity component — an ordinary bond, FA-15's mirror.
  noEquity: {
    inputs: fa19With({ proceeds: "87011.57" }),
    expected: {
      status: "invalid",
      reason: "equity_not_positive",
      liabilityComponent: "87011.57",
      equityComponent: "0.00",
      carryingAtConversion: "91830.26",
    },
  },
  // 6. Share capital 200,000.00 above Bc + E = 104,818.69.
  shareCapitalExceeds: {
    inputs: fa19With({ shareCapital: "200000.00" }),
    expected: {
      status: "invalid",
      reason: "share_capital_exceeds",
      liabilityComponent: "87011.57",
      equityComponent: "12988.43",
      carryingAtConversion: "91830.26",
    },
  },
  // 10. Coupon 20 % for 60 periods discounted at 0.01 %: L far above the proceeds, E < 0.
  splitFails: {
    inputs: fa19With({
      faceValue: MAX,
      couponRatePercent: "20.00",
      periods: "60",
      marketRatePercent: "0.01",
      proceeds: MAX,
    }),
    expected: {
      status: "invalid",
      reason: "equity_not_positive",
      liabilityComponent: "12957493783.25",
      equityComponent: "-11957493783.26", // 999,999,999.99 − 12,957,493,783.25
      carryingAtConversion: "12560065411.58",
    },
  },
};

/** 11. Conversion after the last period: a field issue, nothing calculated. */
export const fa19LateConversion = fa19With({ conversionPeriod: "6" });

/** 12. The smallest split: L 1.00 at 0.01 % rounds to the face; no interest, so no interest entry. */
export const fa19Smallest: BondPayableContrast = {
  inputs: fa19With({
    faceValue: "1.00",
    couponRatePercent: "0.00",
    periods: "1",
    marketRatePercent: "0.01",
    proceeds: "1.01",
    conversionPeriod: "1",
    shareCapital: "0.01",
  }),
  expected: {
    status: "ok",
    liabilityComponent: "1.00", // 1.00 ÷ 1.0001, rounded
    equityComponent: "0.01",
    interestAdjustment: "0.00",
    couponCash: "0.00",
    marketRatePercent: "0.0100",
    conversionPeriod: 1,
    scheduleRows: 1,
    schedule: [row(1, "1.00", "0.00", "0.00", "0.00", "1.00")],
    totalInterestExpense: "0.00",
    carryingAtConversion: "1.00",
    interestAdjustmentAtConversion: "0.00",
    shareCapital: "0.01",
    capitalReserve: "1.00", // 1.00 + 0.01 − 0.01
    entries: [
      entry(
        "issue",
        debit("bank", "1.01"),
        credit("bondFace", "1.00"),
        credit("otherEquityInstruments", "0.01"),
      ),
      entry(
        "conversion",
        debit("bondFace", "1.00"),
        debit("otherEquityInstruments", "0.01"),
        credit("shareCapital", "0.01"),
        credit("capitalReserve", "1.00"),
      ),
    ],
  },
};

const zeroCouponHead = { couponCash: "0.00", marketRatePercent: "20.0000" } as const;
export const fa19Limits: Record<"cents" | "widest", PartialContrast> = {
  // 8. Face 1.00 for 14 periods at 20 %: L = 1 ÷ 1.2^14 = 0.0779 → 0.08.
  cents: {
    inputs: fa19With({
      faceValue: "1.00",
      couponRatePercent: "0.00",
      periods: "14",
      marketRatePercent: "20.00",
      proceeds: "0.80",
      conversionPeriod: "14",
      shareCapital: "0.01",
    }),
    head: {
      status: "ok",
      liabilityComponent: "0.08",
      equityComponent: "0.72",
      interestAdjustment: "0.92",
      ...zeroCouponHead,
      conversionPeriod: 14,
      scheduleRows: 14,
      totalInterestExpense: "0.92", // 1.00 − 0.08
      carryingAtConversion: "1.00",
      interestAdjustmentAtConversion: "0.00",
      shareCapital: "0.01",
      capitalReserve: "1.71", // 1.00 + 0.72 − 0.01
    },
    rows: [
      row(1, "0.08", "0.01", "0.00", "0.01", "0.09"),
      row(2, "0.09", "0.02", "0.00", "0.02", "0.11"),
      row(14, "0.83", "0.17", "0.00", "0.17", "1.00"),
    ],
    entrySteps: ["issue", "firstInterest", "conversion"],
  },
  // 9. Every amount at its widest, 60 periods at 20 %: L = 999,999,999.99 ÷ 1.2^60.
  widest: {
    inputs: fa19With({
      faceValue: MAX,
      couponRatePercent: "0.00",
      periods: "60",
      marketRatePercent: "20.00",
      proceeds: MAX,
      conversionPeriod: "60",
      shareCapital: MAX,
    }),
    head: {
      status: "ok",
      liabilityComponent: "17747.01",
      equityComponent: "999982252.98",
      interestAdjustment: "999982252.98",
      ...zeroCouponHead,
      conversionPeriod: 60,
      scheduleRows: 60,
      totalInterestExpense: "999982252.98",
      carryingAtConversion: MAX,
      interestAdjustmentAtConversion: "0.00",
      shareCapital: MAX,
      capitalReserve: "999982252.98", // 999,999,999.99 + 999,982,252.98 − 999,999,999.99
    },
    rows: [
      row(1, "17747.01", "3549.40", "0.00", "3549.40", "21296.41"),
      row(60, "833333333.33", "166666666.66", "0.00", "166666666.66", MAX),
    ],
    entrySteps: ["issue", "firstInterest", "conversion"],
  },
};
