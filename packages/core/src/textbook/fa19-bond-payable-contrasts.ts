// FA-19 (FAMA-37, D1077): the task book's contrasts 1–4 and 7, each the sample with some inputs
// changed; the refusals and the limits are in fa19-bond-payable-limits.ts. Every expected value is
// a hand-calculated constant (D841).
import type { BondPayableContrast } from "./bond-payable-types.ts";
import {
  couponPaid,
  credit,
  debit,
  entry,
  fa19FirstInterest,
  fa19Issue,
  fa19Rows,
  fa19Split,
  fa19With,
  row,
} from "./fa19-bond-payable.ts";

/** Conversion of the face 100,000.00 and an equity component into share capital 10,000.00. */
const converted = (
  equity: string,
  adjustment: readonly ReturnType<typeof credit>[],
  reserve: string,
) =>
  entry(
    "conversion",
    debit("bondFace", "100000.00"),
    debit("otherEquityInstruments", equity),
    ...adjustment,
    credit("shareCapital", "10000.00"),
    credit("capitalReserve", reserve),
  );
const atPar = row(1, "100000.00", "5000.00", "5000.00", "0.00", "100000.00");

export const fa19Contrasts: Record<
  "atMaturity" | "couponAtMarket" | "zeroCoupon" | "premium" | "onePeriod",
  BondPayableContrast
> = {
  // 1. Converts at the end of period 5: the discount is fully amortised, no adjustment left.
  atMaturity: {
    inputs: fa19With({ conversionPeriod: "5" }),
    expected: {
      ...fa19Split,
      conversionPeriod: 5,
      scheduleRows: 5,
      schedule: fa19Rows,
      totalInterestExpense: "22988.43", // 12,988.43 + 5 × 2,000.00
      carryingAtConversion: "100000.00",
      interestAdjustmentAtConversion: "0.00",
      shareCapital: "10000.00",
      capitalReserve: "102988.43", // 100,000.00 + 12,988.43 − 10,000.00
      entries: [
        fa19Issue,
        fa19FirstInterest,
        couponPaid("2000.00"),
        converted("12988.43", [], "102988.43"),
      ],
    },
  },
  // 2. Coupon 5 % = the market rate, proceeds 105,000.00: L = face, no discount, E = 5,000.00.
  couponAtMarket: {
    inputs: fa19With({ couponRatePercent: "5.00", proceeds: "105000.00" }),
    expected: {
      status: "ok",
      liabilityComponent: "100000.00",
      equityComponent: "5000.00",
      interestAdjustment: "0.00",
      couponCash: "5000.00",
      marketRatePercent: "5.0000",
      conversionPeriod: 2,
      scheduleRows: 2,
      schedule: [atPar, { ...atPar, period: 2 }],
      totalInterestExpense: "10000.00",
      carryingAtConversion: "100000.00",
      interestAdjustmentAtConversion: "0.00",
      shareCapital: "10000.00",
      capitalReserve: "95000.00", // 100,000.00 + 5,000.00 − 10,000.00
      entries: [
        entry(
          "issue",
          debit("bank", "105000.00"),
          credit("bondFace", "100000.00"),
          credit("otherEquityInstruments", "5000.00"),
        ),
        entry(
          "firstInterest",
          debit("financeCosts", "5000.00"),
          credit("interestPayable", "5000.00"),
        ),
        couponPaid("5000.00"),
        converted("5000.00", [], "95000.00"),
      ],
    },
  },
  // 3. Zero coupon, proceeds 90,000.00: L = 100,000 × 0.783526; no coupon, so no coupon entry.
  zeroCoupon: {
    inputs: fa19With({ couponRatePercent: "0.00", proceeds: "90000.00" }),
    expected: {
      status: "ok",
      liabilityComponent: "78352.62",
      equityComponent: "11647.38", // 90,000.00 − 78,352.62
      interestAdjustment: "21647.38", // 100,000.00 − 78,352.62
      couponCash: "0.00",
      marketRatePercent: "5.0000",
      conversionPeriod: 2,
      scheduleRows: 2,
      schedule: [
        row(1, "78352.62", "3917.63", "0.00", "3917.63", "82270.25"),
        row(2, "82270.25", "4113.51", "0.00", "4113.51", "86383.76"),
      ],
      totalInterestExpense: "8031.14", // 3,917.63 + 4,113.51
      carryingAtConversion: "86383.76",
      interestAdjustmentAtConversion: "13616.24", // 21,647.38 − 8,031.14
      shareCapital: "10000.00",
      capitalReserve: "88031.14", // 86,383.76 + 11,647.38 − 10,000.00
      entries: [
        entry(
          "issue",
          debit("bank", "90000.00"),
          debit("bondAdjustment", "21647.38"),
          credit("bondFace", "100000.00"),
          credit("otherEquityInstruments", "11647.38"),
        ),
        entry(
          "firstInterest",
          debit("financeCosts", "3917.63"),
          credit("bondAdjustment", "3917.63"),
        ),
        converted("11647.38", [credit("bondAdjustment", "13616.24")], "88031.14"),
      ],
    },
  },
  // 4. Coupon 6 % above the market rate, proceeds 106,000.00: a premium (a credit adjustment).
  premium: {
    inputs: fa19With({ couponRatePercent: "6.00", proceeds: "106000.00" }),
    expected: {
      status: "ok",
      liabilityComponent: "104329.48", // 6,000 × 4.329477 + 100,000 × 0.783526
      equityComponent: "1670.52", // 106,000.00 − 104,329.48
      interestAdjustment: "-4329.48",
      couponCash: "6000.00",
      marketRatePercent: "5.0000",
      conversionPeriod: 2,
      scheduleRows: 2,
      schedule: [
        row(1, "104329.48", "5216.47", "6000.00", "-783.53", "103545.95"),
        row(2, "103545.95", "5177.30", "6000.00", "-822.70", "102723.25"),
      ],
      totalInterestExpense: "10393.77", // 5,216.47 + 5,177.30
      carryingAtConversion: "102723.25",
      interestAdjustmentAtConversion: "-2723.25", // −4,329.48 + 783.53 + 822.70
      shareCapital: "10000.00",
      capitalReserve: "94393.77", // 102,723.25 + 1,670.52 − 10,000.00
      entries: [
        entry(
          "issue",
          debit("bank", "106000.00"),
          credit("bondFace", "100000.00"),
          credit("bondAdjustment", "4329.48"),
          credit("otherEquityInstruments", "1670.52"),
        ),
        entry(
          "firstInterest",
          debit("financeCosts", "5216.47"),
          debit("bondAdjustment", "783.53"),
          credit("interestPayable", "6000.00"),
        ),
        couponPaid("6000.00"),
        entry(
          "conversion",
          debit("bondFace", "100000.00"),
          debit("otherEquityInstruments", "1670.52"),
          debit("bondAdjustment", "2723.25"),
          credit("shareCapital", "10000.00"),
          credit("capitalReserve", "94393.77"),
        ),
      ],
    },
  },
  // 7. One period, converting at its end: L = 102,000 ÷ 1.05 = 97,142.86.
  onePeriod: {
    inputs: fa19With({ periods: "1", conversionPeriod: "1" }),
    expected: {
      ...fa19Split,
      liabilityComponent: "97142.86",
      equityComponent: "2857.14",
      interestAdjustment: "2857.14",
      conversionPeriod: 1,
      scheduleRows: 1,
      schedule: [row(1, "97142.86", "4857.14", "2000.00", "2857.14", "100000.00")],
      totalInterestExpense: "4857.14",
      carryingAtConversion: "100000.00",
      interestAdjustmentAtConversion: "0.00",
      shareCapital: "10000.00",
      capitalReserve: "92857.14", // 100,000.00 + 2,857.14 − 10,000.00
      entries: [
        entry(
          "issue",
          debit("bank", "100000.00"),
          debit("bondAdjustment", "2857.14"),
          credit("bondFace", "100000.00"),
          credit("otherEquityInstruments", "2857.14"),
        ),
        entry(
          "firstInterest",
          debit("financeCosts", "4857.14"),
          credit("interestPayable", "2000.00"),
          credit("bondAdjustment", "2857.14"),
        ),
        couponPaid("2000.00"),
        converted("2857.14", [], "92857.14"),
      ],
    },
  },
};
