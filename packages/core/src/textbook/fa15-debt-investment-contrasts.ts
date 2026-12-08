// FA-15 (FAMA-33, D1055): the task book's contrasts 1–5 and 8 and the upper bound's `ok` side,
// beside fa15-debt-investment.ts so that file stays short. Every expected value is a hand-calculated
// constant (D841); each contrast gives all five inputs.
import type { DebtInvestmentContrast } from "./debt-investment-types.ts";
import { credit, debit, entry, firstCoupon, row } from "./fa15-debt-investment.ts";

const F = "100000.00";
const inputs = (couponRatePercent: string, periods: string, price: string, costs = "0") => ({
  faceValue: F,
  couponRatePercent,
  periods,
  price,
  transactionCosts: costs,
});

/** Contrast 8's 60 identical rows: a coupon of round(0.002) = 0.00 is a zero-coupon cent at 0 %. */
const smallRows = Array.from({ length: 60 }, (_, i) =>
  row(i + 1, "0.01", "0.00", "0.00", "0.00", "0.01"),
);

export const fa15Contrasts: {
  readonly premium: DebtInvestmentContrast;
  readonly atPar: DebtInvestmentContrast;
  readonly zeroCoupon: DebtInvestmentContrast;
  readonly zeroRate: DebtInvestmentContrast;
  readonly onePeriod: DebtInvestmentContrast;
  readonly smallLong: DebtInvestmentContrast;
  readonly rateAtLimit: DebtInvestmentContrast;
} = {
  // 1. A premium: income falls short of the coupon and the adjustment is credited.
  premium: {
    inputs: inputs("6.00", "5", "103000.00", "1000.00"),
    rateNumerator: 50_742_048_471_776_629n,
    expected: {
      status: "ok",
      initialAmount: "104000.00",
      interestAdjustment: "4000.00",
      couponCash: "6000.00",
      effectiveRatePercent: "5.0742",
      totalInterestIncome: "26000.00", // 6,000 × 5 + 100,000 − 104,000
      scheduleRows: 5,
      schedule: [
        row(1, "104000.00", "5277.17", "6000.00", "-722.83", "103277.17"),
        row(2, "103277.17", "5240.50", "6000.00", "-759.50", "102517.67"),
        row(3, "102517.67", "5201.95", "6000.00", "-798.05", "101719.62"),
        row(4, "101719.62", "5161.47", "6000.00", "-838.53", "100881.09"),
        row(5, "100881.09", "5118.91", "6000.00", "-881.09", F),
      ],
      entries: [
        entry(
          "initialRecognition",
          debit("debtInvestmentCost", F),
          debit("debtInvestmentAdjustment", "4000.00"),
          credit("bank", "104000.00"),
        ),
        entry(
          "firstInterest",
          debit("interestReceivable", "6000.00"),
          credit("investmentIncome", "5277.17"),
          credit("debtInvestmentAdjustment", "722.83"),
        ),
        firstCoupon("6000.00"),
      ],
    },
  },
  // 2. At par: the effective rate is the coupon rate and nothing is amortised.
  atPar: {
    inputs: inputs("4.00", "5", F),
    expected: {
      status: "ok",
      initialAmount: F,
      interestAdjustment: "0.00",
      couponCash: "4000.00",
      effectiveRatePercent: "4.0000",
      totalInterestIncome: "20000.00",
      scheduleRows: 5,
      schedule: [1, 2, 3, 4, 5].map((p) => row(p, F, "4000.00", "4000.00", "0.00", F)),
      entries: [
        entry("initialRecognition", debit("debtInvestmentCost", F), credit("bank", F)),
        entry(
          "firstInterest",
          debit("interestReceivable", "4000.00"),
          credit("investmentIncome", "4000.00"),
        ),
        firstCoupon("4000.00"),
      ],
    },
  },
  // 3. Zero coupon: every period's income is amortisation and no coupon is collected.
  zeroCoupon: {
    inputs: inputs("0.00", "5", "80000.00"),
    rateNumerator: 45_639_552_591_273_230n,
    expected: {
      status: "ok",
      initialAmount: "80000.00",
      interestAdjustment: "-20000.00",
      couponCash: "0.00",
      effectiveRatePercent: "4.5640",
      totalInterestIncome: "20000.00",
      scheduleRows: 5,
      schedule: [
        row(1, "80000.00", "3651.16", "0.00", "3651.16", "83651.16"),
        row(2, "83651.16", "3817.81", "0.00", "3817.81", "87468.97"),
        row(3, "87468.97", "3992.04", "0.00", "3992.04", "91461.01"),
        row(4, "91461.01", "4174.24", "0.00", "4174.24", "95635.25"),
        row(5, "95635.25", "4364.75", "0.00", "4364.75", F),
      ],
      entries: [
        entry(
          "initialRecognition",
          debit("debtInvestmentCost", F),
          credit("debtInvestmentAdjustment", "20000.00"),
          credit("bank", "80000.00"),
        ),
        entry(
          "firstInterest",
          debit("debtInvestmentAdjustment", "3651.16"),
          credit("investmentIncome", "3651.16"),
        ),
      ],
    },
  },
  // 4. A zero effective rate: C is exactly the undiscounted 120,000; no income at all.
  zeroRate: {
    inputs: inputs("4.00", "5", "120000.00"),
    rateNumerator: 0n,
    expected: {
      status: "ok",
      initialAmount: "120000.00",
      interestAdjustment: "20000.00",
      couponCash: "4000.00",
      effectiveRatePercent: "0.0000",
      totalInterestIncome: "0.00",
      scheduleRows: 5,
      schedule: [
        row(1, "120000.00", "0.00", "4000.00", "-4000.00", "116000.00"),
        row(2, "116000.00", "0.00", "4000.00", "-4000.00", "112000.00"),
        row(3, "112000.00", "0.00", "4000.00", "-4000.00", "108000.00"),
        row(4, "108000.00", "0.00", "4000.00", "-4000.00", "104000.00"),
        row(5, "104000.00", "0.00", "4000.00", "-4000.00", F),
      ],
      entries: [
        entry(
          "initialRecognition",
          debit("debtInvestmentCost", F),
          debit("debtInvestmentAdjustment", "20000.00"),
          credit("bank", "120000.00"),
        ),
        entry(
          "firstInterest",
          debit("interestReceivable", "4000.00"),
          credit("debtInvestmentAdjustment", "4000.00"),
        ),
        firstCoupon("4000.00"),
      ],
    },
  },
  // 5. One period: 104,000 / 99,000 − 1 = 5/99 = 5.0505…%.
  onePeriod: {
    inputs: inputs("4.00", "1", "99000.00"),
    rateNumerator: 50_505_050_505_050_505n,
    expected: {
      status: "ok",
      initialAmount: "99000.00",
      interestAdjustment: "-1000.00",
      couponCash: "4000.00",
      effectiveRatePercent: "5.0505",
      totalInterestIncome: "5000.00",
      scheduleRows: 1,
      schedule: [row(1, "99000.00", "5000.00", "4000.00", "1000.00", F)],
      entries: [
        entry(
          "initialRecognition",
          debit("debtInvestmentCost", F),
          credit("debtInvestmentAdjustment", "1000.00"),
          credit("bank", "99000.00"),
        ),
        entry(
          "firstInterest",
          debit("interestReceivable", "4000.00"),
          debit("debtInvestmentAdjustment", "1000.00"),
          credit("investmentIncome", "5000.00"),
        ),
        firstCoupon("4000.00"),
      ],
    },
  },
  // 8. One cent at 20 % for 60 periods: the coupon rounds to 0.00, so only recognition remains.
  smallLong: {
    inputs: {
      faceValue: "0.01",
      couponRatePercent: "20.00",
      periods: "60",
      price: "0.01",
      transactionCosts: "0",
    },
    rateNumerator: 0n,
    expected: {
      status: "ok",
      initialAmount: "0.01",
      interestAdjustment: "0.00",
      couponCash: "0.00",
      effectiveRatePercent: "0.0000",
      totalInterestIncome: "0.00",
      scheduleRows: 60,
      schedule: smallRows,
      entries: [
        entry("initialRecognition", debit("debtInvestmentCost", "0.01"), credit("bank", "0.01")),
      ],
    },
  },
  // Upper bound, `ok` side: 100 / (1 + r) = 50 exactly at r = 100 %, so k = 10^18.
  rateAtLimit: {
    inputs: {
      faceValue: "100.00",
      couponRatePercent: "0.00",
      periods: "1",
      price: "50.00",
      transactionCosts: "0",
    },
    rateNumerator: 10n ** 18n,
    expected: {
      status: "ok",
      initialAmount: "50.00",
      interestAdjustment: "-50.00",
      couponCash: "0.00",
      effectiveRatePercent: "100.0000",
      totalInterestIncome: "50.00",
      scheduleRows: 1,
      schedule: [row(1, "50.00", "50.00", "0.00", "50.00", "100.00")],
      entries: [
        entry(
          "initialRecognition",
          debit("debtInvestmentCost", "100.00"),
          credit("debtInvestmentAdjustment", "50.00"),
          credit("bank", "50.00"),
        ),
        entry(
          "firstInterest",
          debit("debtInvestmentAdjustment", "50.00"),
          credit("investmentIncome", "50.00"),
        ),
      ],
    },
  },
};
