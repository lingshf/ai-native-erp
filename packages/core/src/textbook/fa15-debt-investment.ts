// FA-15 (FAMA-33, D1055): a debt investment at amortised cost, bought at a discount: face value
// 1,250,000.00 with a 4.72 % coupon each period for five periods, paid 995,000.00 plus 5,000.00 of
// transaction costs. The effective rate is the exact one, k / 10^18, and each closing balance is the
// rounded present value of the cash flows still to come. Own data in the style of textbook
// examples; every expected value is a hand-calculated constant, never computed by the system under
// test (D841).
import type {
  DebtInvestmentEntryExpectation,
  DebtInvestmentLineExpectation,
  DebtInvestmentScenario,
  DebtScheduleRowExpectation,
} from "./debt-investment-types.ts";

type Step = DebtInvestmentEntryExpectation["step"];
type Account = DebtInvestmentLineExpectation["account"];
/** A debit line and a credit line. */
export const debit = (account: Account, amount: string): DebtInvestmentLineExpectation => ({
  side: "debit",
  account,
  amount,
});
export const credit = (account: Account, amount: string): DebtInvestmentLineExpectation => ({
  side: "credit",
  account,
  amount,
});
/** One preview entry: its step and its lines, debits first. */
export const entry = (
  step: Step,
  ...lines: DebtInvestmentLineExpectation[]
): DebtInvestmentEntryExpectation => ({ step, lines });
/** One schedule row: period, opening, interest income, coupon, amortisation, closing. */
export const row = (
  period: number,
  opening: string,
  interestIncome: string,
  coupon: string,
  amortisation: string,
  closing: string,
): DebtScheduleRowExpectation => ({
  period,
  opening,
  interestIncome,
  coupon,
  amortisation,
  closing,
});
/** The coupon entry: the receivable collected in cash. */
export const firstCoupon = (amount: string) =>
  entry("firstCoupon", debit("bank", amount), credit("interestReceivable", amount));

const C = "59000.00"; // 1,250,000 × 4.72 %

export const fa15DebtInvestment: DebtInvestmentScenario = {
  id: "FA-15",
  title: "以摊余成本计量的债权投资 / A debt investment at amortised cost",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["Long-term liabilities"] },
    { book: "cpa-kuaiji", chapters: ["金融工具"] },
  ],
  inputs: {
    faceValue: "1250000.00",
    couponRatePercent: "4.72",
    periods: "5",
    price: "995000.00",
    transactionCosts: "5000.00",
  },
  // At 10 % the cash flows are worth 999,808.07, 191.93 short of 1,000,000: the textbook's plug.
  rateNumerator: 99_953_186_689_068_726n,
  expected: {
    status: "ok",
    initialAmount: "1000000.00", // 995,000 + 5,000
    interestAdjustment: "-250000.00", // 1,000,000 − 1,250,000: a discount
    couponCash: C,
    effectiveRatePercent: "9.9953",
    totalInterestIncome: "545000.00", // 59,000 × 5 + 1,250,000 − 1,000,000
    scheduleRows: 5,
    schedule: [
      row(1, "1000000.00", "99953.19", C, "40953.19", "1040953.19"),
      row(2, "1040953.19", "104046.58", C, "45046.58", "1085999.77"),
      row(3, "1085999.77", "108549.14", C, "49549.14", "1135548.91"),
      row(4, "1135548.91", "113501.74", C, "54501.74", "1190050.65"),
      row(5, "1190050.65", "118949.35", C, "59949.35", "1250000.00"),
    ],
    entries: [
      entry(
        "initialRecognition",
        debit("debtInvestmentCost", "1250000.00"),
        credit("debtInvestmentAdjustment", "250000.00"),
        credit("bank", "1000000.00"),
      ),
      entry(
        "firstInterest",
        debit("interestReceivable", C),
        debit("debtInvestmentAdjustment", "40953.19"),
        credit("investmentIncome", "99953.19"),
      ),
      firstCoupon(C),
    ],
  },
};
