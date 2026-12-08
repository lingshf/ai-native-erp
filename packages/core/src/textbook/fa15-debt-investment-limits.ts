// FA-15 (FAMA-33, D1055): the whole-set refusals (contrasts 6 and 7, the upper bound's refused
// side) and every field at its limit, the widest context for the D990 length table. Every expected
// value is a hand-calculated constant (D841).
import type {
  DebtInvestmentRefusalCase,
  DebtInvestmentSampleInputs,
  DebtScheduleRowExpectation,
} from "./debt-investment-types.ts";
import { row } from "./fa15-debt-investment.ts";

const refused = (
  reason: "rate_below_zero" | "rate_above_limit",
  initialAmount: string,
  undiscountedCashFlows: string,
) => ({ status: "invalid" as const, reason, initialAmount, undiscountedCashFlows });

export const fa15Refusals: {
  readonly belowZero: DebtInvestmentRefusalCase;
  readonly aboveLimit: DebtInvestmentRefusalCase;
  readonly justAboveLimit: DebtInvestmentRefusalCase;
} = {
  // 6. One cent more than contrast 4: 120,000.01 > 4,000 × 5 + 100,000, a negative rate.
  belowZero: {
    inputs: {
      faceValue: "100000.00",
      couponRatePercent: "4.00",
      periods: "5",
      price: "120000.00",
      transactionCosts: "0.01",
    },
    expected: refused("rate_below_zero", "120000.01", "120000.00"),
  },
  // 7. 1.00 is below the cash flows' present value at 100 % a period.
  aboveLimit: {
    inputs: {
      faceValue: "100000.00",
      couponRatePercent: "4.00",
      periods: "5",
      price: "1.00",
      transactionCosts: "0",
    },
    expected: refused("rate_above_limit", "1.00", "120000.00"),
  },
  // Upper bound, refused side: 49.99 < 100 / 2.
  justAboveLimit: {
    inputs: {
      faceValue: "100.00",
      couponRatePercent: "0.00",
      periods: "1",
      price: "49.99",
      transactionCosts: "0",
    },
    expected: refused("rate_above_limit", "49.99", "100.00"),
  },
};

const MAX = "999999999.99";
/** The longest context for the D990 length table: every field at its limit, a premium. */
export const fa15Widest: {
  readonly inputs: DebtInvestmentSampleInputs;
  readonly rateNumerator: bigint;
  readonly expected: {
    readonly initialAmount: string;
    readonly interestAdjustment: string;
    readonly couponCash: string;
    readonly effectiveRatePercent: string;
    readonly totalInterestIncome: string;
    readonly scheduleRows: number;
    readonly firstRow: DebtScheduleRowExpectation;
    readonly secondClosing: string;
    readonly lastRow: DebtScheduleRowExpectation;
  };
} = {
  inputs: {
    faceValue: MAX,
    couponRatePercent: "20.00",
    periods: "60",
    price: MAX,
    transactionCosts: MAX,
  },
  rateNumerator: 99_834_017_860_375_982n,
  expected: {
    initialAmount: "1999999999.98",
    interestAdjustment: MAX,
    couponCash: "200000000.00",
    effectiveRatePercent: "9.9834",
    totalInterestIncome: "11000000000.01", // 200,000,000 × 60 + 999,999,999.99 − 1,999,999,999.98
    scheduleRows: 60,
    firstRow: row(
      1,
      "1999999999.98",
      "199668035.72",
      "200000000.00",
      "-331964.28",
      "1999668035.70",
    ),
    secondClosing: "1999302930.09",
    lastRow: row(60, "1091073726.13", "108926273.86", "200000000.00", "-91073726.14", MAX),
  },
};
