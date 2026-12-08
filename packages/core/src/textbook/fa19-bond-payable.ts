// FA-19 (FAMA-37, D1077): a 5-period convertible bond, face 100,000.00, coupon 2 %, issued at par
// where a similar bond without the conversion right yields 5 %; the whole issue converts at the end
// of period 2 into shares of par 10,000.00. Every expected value is a hand-calculated constant,
// never computed by the system under test (D841). Own data in the style of textbook examples.
import type {
  BondPayableEntryExpectation,
  BondPayableExpectation,
  BondPayableLineExpectation,
  BondPayableRowExpectation,
  BondPayableSampleInputs,
  BondPayableSampleStep,
  BondPayableScenario,
} from "./bond-payable-types.ts";

type Account = BondPayableLineExpectation["account"];
const line =
  (side: BondPayableLineExpectation["side"]) =>
  (account: Account, amount: string): BondPayableLineExpectation => ({ side, account, amount });
/** A debit line and a credit line. */
export const debit = line("debit");
export const credit = line("credit");
/** One preview entry: its step and its lines, debits first. */
export const entry = (
  step: BondPayableSampleStep,
  ...lines: BondPayableLineExpectation[]
): BondPayableEntryExpectation => ({ step, lines });
/** A period: opening, interest expense, coupon, amortisation, closing. */
export const row = (
  period: number,
  opening: string,
  interestExpense: string,
  coupon: string,
  amortisation: string,
  closing: string,
): BondPayableRowExpectation => ({
  period,
  opening,
  interestExpense,
  coupon,
  amortisation,
  closing,
});
/** The coupon paid: debit interest payable, credit the bank. */
export const couponPaid = (amount: string) =>
  entry("firstCoupon", debit("interestPayable", amount), credit("bank", amount));

/** FA-19's seven inputs, shared by most contrasts. */
export const fa19Inputs: BondPayableSampleInputs = {
  faceValue: "100000.00",
  couponRatePercent: "2.00",
  periods: "5",
  marketRatePercent: "5.00",
  proceeds: "100000.00",
  conversionPeriod: "2",
  shareCapital: "10000.00",
};
/** The split at 5 %: coupon 2,000.00 a period; L = 2,000 × 4.329477 + 100,000 × 0.783526. */
export const fa19Split = {
  status: "ok",
  liabilityComponent: "87011.57",
  equityComponent: "12988.43", // 100,000.00 − 87,011.57
  interestAdjustment: "12988.43", // 100,000.00 − 87,011.57, a debit
  couponCash: "2000.00",
  marketRatePercent: "5.0000",
} as const;
/** Periods 1–5 at 5 % on the opening amortised cost; period 5 closes at the face. */
export const fa19Rows = [
  row(1, "87011.57", "4350.58", "2000.00", "2350.58", "89362.15"),
  row(2, "89362.15", "4468.11", "2000.00", "2468.11", "91830.26"),
  row(3, "91830.26", "4591.51", "2000.00", "2591.51", "94421.77"),
  row(4, "94421.77", "4721.09", "2000.00", "2721.09", "97142.86"),
  row(5, "97142.86", "4857.14", "2000.00", "2857.14", "100000.00"),
] as const;
/** Issue at par: the bank 100,000.00 split into the face, the discount and the equity component. */
export const fa19Issue = entry(
  "issue",
  debit("bank", "100000.00"),
  debit("bondAdjustment", "12988.43"),
  credit("bondFace", "100000.00"),
  credit("otherEquityInstruments", "12988.43"),
);
/** Period 1: expense 4,350.58 at 5 %, coupon 2,000.00 payable, 2,350.58 of the discount amortised. */
export const fa19FirstInterest = entry(
  "firstInterest",
  debit("financeCosts", "4350.58"),
  credit("interestPayable", "2000.00"),
  credit("bondAdjustment", "2350.58"),
);

const expected: BondPayableExpectation = {
  ...fa19Split,
  conversionPeriod: 2,
  scheduleRows: 2,
  schedule: fa19Rows.slice(0, 2),
  totalInterestExpense: "8818.69", // 4,350.58 + 4,468.11
  carryingAtConversion: "91830.26",
  interestAdjustmentAtConversion: "8169.74", // 12,988.43 − 2,350.58 − 2,468.11
  shareCapital: "10000.00",
  capitalReserve: "94818.69", // 91,830.26 + 12,988.43 − 10,000.00
  entries: [
    fa19Issue,
    fa19FirstInterest,
    couponPaid("2000.00"),
    entry(
      "conversion",
      debit("bondFace", "100000.00"),
      debit("otherEquityInstruments", "12988.43"),
      credit("bondAdjustment", "8169.74"),
      credit("shareCapital", "10000.00"),
      credit("capitalReserve", "94818.69"),
    ),
  ],
};

export const fa19BondPayable: BondPayableScenario = {
  id: "FA-19",
  title: "可转换公司债券（发行方）/ Convertible bonds: issuer",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["金融工具"] }],
  inputs: fa19Inputs,
  expected,
};

/** The sample with some inputs changed. */
export const fa19With = (changes: Partial<BondPayableSampleInputs>): BondPayableSampleInputs => ({
  ...fa19Inputs,
  ...changes,
});
