// FA-16 (FAMA-34, D1059): FA-15's bond held to collect and sell, so measured at fair value through
// other comprehensive income. Sold at the end of period 3 for 1,150,000.00 after closing fair values
// of 1,050,000.00 and 1,100,000.00. Rows 1..d are FA-15's hand-calculated rows; the fair-value
// columns, the disposal and the entries are hand-calculated constants too, never computed by the
// system under test (D841). Own data in the style of textbook examples.
import type { DebtScheduleRowExpectation } from "./debt-investment-types.ts";
import { fa15DebtInvestment } from "./fa15-debt-investment.ts";
import type {
  FvociDebtDisposalExpectation,
  FvociDebtEntryExpectation,
  FvociDebtLineExpectation,
  FvociDebtRowExpectation,
  FvociDebtSampleStep,
  FvociDebtScenario,
} from "./fvoci-debt-types.ts";

type Account = FvociDebtLineExpectation["account"];
/** A debit line and a credit line. */
export const debit = (account: Account, amount: string): FvociDebtLineExpectation => ({
  side: "debit",
  account,
  amount,
});
export const credit = (account: Account, amount: string): FvociDebtLineExpectation => ({
  side: "credit",
  account,
  amount,
});
/** One preview entry: its step and its lines, debits first. */
export const entry = (
  step: FvociDebtSampleStep,
  ...lines: FvociDebtLineExpectation[]
): FvociDebtEntryExpectation => ({ step, lines });
/** A rise in fair value: debit the asset's fair-value change, credit OCI. */
export const fairValueUp = (step: FvociDebtSampleStep, amount: string) =>
  entry(
    step,
    debit("fvociDebtFairValueChange", amount),
    credit("otherComprehensiveIncome", amount),
  );
/** A fall in fair value: debit OCI, credit the asset's fair-value change. */
export const fairValueDown = (step: FvociDebtSampleStep, amount: string) =>
  entry(
    step,
    debit("otherComprehensiveIncome", amount),
    credit("fvociDebtFairValueChange", amount),
  );
/** A positive accumulated OCI reclassified: debit OCI, credit investment income. */
export const reclassifiedGain = (amount: string) =>
  entry(
    "ociReclassification",
    debit("otherComprehensiveIncome", amount),
    credit("investmentIncome", amount),
  );
/** A negative accumulated OCI reclassified: debit investment income, credit OCI. */
export const reclassifiedLoss = (amount: string) =>
  entry(
    "ociReclassification",
    debit("investmentIncome", amount),
    credit("otherComprehensiveIncome", amount),
  );
/** A FIN-1 row with the period's fair value, change and accumulated OCI. */
export const withFairValue = (
  amortised: DebtScheduleRowExpectation | undefined,
  fairValue: string,
  fairValueChange: string,
  accumulatedOci: string,
): FvociDebtRowExpectation => {
  if (!amortised) throw new RangeError("no such FIN-1 row");
  return { ...amortised, fairValue, fairValueChange, accumulatedOci };
};
/** The disposal; the carrying amount is the price and the reclassified OCI is the total gain. */
export const disposalOf = (
  period: number,
  price: string,
  amortisedCost: string,
  gain: string,
): FvociDebtDisposalExpectation => ({
  period,
  price,
  amortisedCost,
  carryingAmount: price,
  ociReclassified: gain,
  totalGain: gain,
});

const FA15 = fa15DebtInvestment.expected;
/** FA-15's rows: the same bond's amortised cost, identical cell by cell (D1059 ③). */
export const fa15Rows = FA15.schedule;
const C = FA15.couponCash;
/** FA-16's first three entries: FA-15's with this classification's two asset accounts. */
export const fa16BondEntries = [
  entry(
    "initialRecognition",
    debit("fvociDebtCost", "1250000.00"),
    credit("fvociDebtAdjustment", "250000.00"),
    credit("bank", "1000000.00"),
  ),
  entry(
    "firstInterest",
    debit("interestReceivable", C),
    debit("fvociDebtAdjustment", "40953.19"),
    credit("investmentIncome", "99953.19"),
  ),
  entry("firstCoupon", debit("bank", C), credit("interestReceivable", C)),
];
/** FA-15's five inputs, shared by FA-16 and most of its contrasts. */
export const fa15Bond = fa15DebtInvestment.inputs;

export const fa16FvociDebt: FvociDebtScenario = {
  id: "FA-16",
  title: "其他债权投资（FVOCI）/ A debt investment at fair value through OCI",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["金融工具"] }],
  inputs: {
    ...fa15Bond,
    disposalPeriod: "3",
    fairValues: ["1050000.00", "1100000.00"],
    disposalPrice: "1150000.00",
  },
  expected: {
    status: "ok",
    initialAmount: "1000000.00",
    interestAdjustment: "-250000.00",
    couponCash: C,
    effectiveRatePercent: "9.9953",
    totalInterestIncome: "312548.91", // 99,953.19 + 104,046.58 + 108,549.14
    scheduleRows: 3,
    schedule: [
      withFairValue(fa15Rows[0], "1050000.00", "9046.81", "9046.81"), // 1,050,000 − 1,040,953.19
      withFairValue(fa15Rows[1], "1100000.00", "4953.42", "14000.23"), // 1,100,000 − 1,085,999.77
      withFairValue(fa15Rows[2], "1150000.00", "450.86", "14451.09"), // 1,150,000 − 1,135,548.91
    ],
    disposal: disposalOf(3, "1150000.00", "1135548.91", "14451.09"),
    entries: [
      ...fa16BondEntries,
      fairValueUp("firstFairValueChange", "9046.81"),
      fairValueUp("disposalFairValueChange", "450.86"),
      entry(
        "disposal",
        debit("bank", "1150000.00"),
        debit("fvociDebtAdjustment", "114451.09"), // 1,250,000 − 1,135,548.91
        credit("fvociDebtCost", "1250000.00"),
        credit("fvociDebtFairValueChange", "14451.09"),
      ),
      reclassifiedGain("14451.09"),
    ],
  },
};
