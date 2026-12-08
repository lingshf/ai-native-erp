// FA-18 (FAMA-36, D1070): contrasts 6–8 — no effective rate, an assessment for the only period,
// one cent above the carrying amount — and every field at its limit, the widest context for the
// D990 length table. Every expected value is a hand-calculated constant (D841).
import type {
  ExpectedCreditLossEntryExpectation,
  ExpectedCreditLossExpectation,
  ExpectedCreditLossRowExpectation,
  ExpectedCreditLossSampleInputs,
} from "./expected-credit-loss-types.ts";
import { fa15Refusals } from "./fa15-debt-investment-limits.ts";
import {
  assessed,
  charged,
  credit,
  debit,
  entry,
  fa15Bond,
  onAmortisedCost,
  onGross,
  reversed,
} from "./fa18-expected-credit-loss.ts";

const MAX = "999999999.99";
const COUPON = "200000000.00"; // 999,999,999.99 × 20 %, rounded

export const fa18Limits: {
  readonly noRate: {
    readonly inputs: ExpectedCreditLossSampleInputs;
    readonly expected: { readonly status: "invalid"; readonly reason: "rate_above_limit" };
  };
  readonly onePeriod: ExpectedCreditLossSampleInputs;
  readonly aboveCarrying: {
    readonly inputs: ExpectedCreditLossSampleInputs;
    readonly limit: string;
  };
  readonly widest: {
    readonly inputs: ExpectedCreditLossSampleInputs;
    readonly expected: Pick<
      ExpectedCreditLossExpectation,
      | "effectiveRatePercent"
      | "assessmentRows"
      | "totalInterestIncome"
      | "totalImpairment"
      | "profitOrLoss"
      | "closingLossAllowance"
      | "closingAmortisedCost"
    > & {
      readonly firstRow: ExpectedCreditLossRowExpectation;
      readonly laterRow: (period: number) => ExpectedCreditLossRowExpectation;
      readonly entries: readonly ExpectedCreditLossEntryExpectation[];
    };
  };
} = {
  // 6. FA-15's contrast 7 with one assessment: no rate up to 100 % a period, FIN-1's reason alone.
  noRate: {
    inputs: { ...fa15Refusals.aboveLimit.inputs, assessments: assessed([1, "0.00"]) },
    expected: { status: "invalid", reason: "rate_above_limit" },
  },
  // 7. One period leaves no period before maturity to assess: count_mismatch.
  onePeriod: { ...fa15Bond, periods: "1", assessments: assessed([1, "0.00"]) },
  // Contrast 5 plus one cent: above period 1's gross carrying amount, the limit shown beside it.
  aboveCarrying: {
    inputs: { ...fa15Bond, assessments: assessed([1, "1040953.20"]) },
    limit: "1040953.19",
  },
  // 8. Bought at par at the limit, 20 % for 60 periods, stage 3 with the whole amount as allowance
  // from period 1: the rate is the coupon's, and from period 2 the basis and income are 0.00.
  widest: {
    inputs: {
      faceValue: MAX,
      couponRatePercent: "20.00",
      periods: "60",
      price: MAX,
      transactionCosts: "0.00",
      assessments: Array.from({ length: 59 }, () => ({ stage: "3", expectedLoss: MAX })),
    },
    expected: {
      effectiveRatePercent: "20.0000",
      assessmentRows: 59,
      firstRow: onGross(1, 3, MAX, [COUPON, COUPON, "0.00", MAX, MAX], [MAX, "0.00"]),
      laterRow: (period) =>
        onAmortisedCost(
          period,
          3,
          "0.00",
          [COUPON, "0.00", COUPON, MAX, "-200000000.00"],
          [MAX, "0.00"],
        ),
      totalInterestIncome: COUPON,
      totalImpairment: "-10600000000.01", // 999,999,999.99 − 58 × 200,000,000
      profitOrLoss: "10800000000.01", // 59 × 200,000,000 − 999,999,999.99
      closingLossAllowance: MAX,
      closingAmortisedCost: "0.00",
      entries: [
        entry(
          "firstInterest",
          debit("interestReceivable", COUPON),
          credit("investmentIncome", COUPON),
        ),
        charged("firstImpairment", MAX),
        entry("lastInterest", debit("interestReceivable", COUPON), credit("lossAllowance", COUPON)),
        reversed("lastImpairment", COUPON),
      ],
    },
  },
};
