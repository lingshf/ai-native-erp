// FA-14 (FAMA-32, D1047): a lessee's lease of five yearly payments in arrears. The liability is the
// present value of the unpaid payments, the right-of-use asset adds the initial direct costs, and
// each balance of the schedule is the rounded present value of the payments still to come. Own data
// in the style of textbook examples; every expected value is a hand-calculated constant, never
// computed by the system under test (D841).
import type {
  LeaseLiabilityEntryExpectation,
  LeaseLiabilityLineExpectation,
  LeaseLiabilityScenario,
  LeaseScheduleRowExpectation,
} from "./lease-liability-types.ts";

type Step = LeaseLiabilityEntryExpectation["step"];
type Account = LeaseLiabilityLineExpectation["account"];
/** A debit line and a credit line. */
export const debit = (account: Account, amount: string): LeaseLiabilityLineExpectation => ({
  side: "debit",
  account,
  amount,
});
export const credit = (account: Account, amount: string): LeaseLiabilityLineExpectation => ({
  side: "credit",
  account,
  amount,
});
/** One preview entry: its step and its lines, debits first. */
export const entry = (
  step: Step,
  ...lines: LeaseLiabilityLineExpectation[]
): LeaseLiabilityEntryExpectation => ({ step, lines });
/** One schedule row: period, opening, interest, payment, closing. */
export const row = (
  period: number,
  opening: string,
  interest: string,
  payment: string,
  closing: string,
): LeaseScheduleRowExpectation => ({ period, opening, interest, payment, closing });

const P = "100000.00";
/** The sample's five rows; contrast 1 (payments in advance) is rows 2–5 renumbered 1–4. */
export const fa14Rows = [
  // closing 354,595.05 = PV of 4 payments at 5 %; interest 354,595.05 − 432,947.67 + 100,000
  row(1, "432947.67", "21647.38", P, "354595.05"),
  row(2, "354595.05", "17729.75", P, "272324.80"),
  row(3, "272324.80", "13616.24", P, "185941.04"),
  // closing 95,238.10 = 100,000 / 1.05 = 95,238.095…; interest 9,297.06 (× 5 % is 9,297.052)
  row(4, "185941.04", "9297.06", P, "95238.10"),
  row(5, "95238.10", "4761.90", P, "0.00"),
] as const;

export const fa14LeaseLiability: LeaseLiabilityScenario = {
  id: "FA-14",
  title: "承租人的租赁负债与使用权资产 / A lessee's lease liability and right-of-use asset",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["Long-term liabilities"] },
    { book: "cpa-kuaiji", chapters: ["租赁"] },
  ],
  inputs: {
    payment: P,
    periods: "5",
    ratePercent: "5.00",
    timing: "end",
    initialDirectCosts: "10000.00",
  },
  expected: {
    status: "ok",
    paidAtCommencement: "0.00",
    leaseLiability: "432947.67", // 100,000 × 4.329476670630… (annuity factor, 5 %, 5 periods)
    rightOfUseAsset: "442947.67", // 432,947.67 + 0 + 10,000
    totalInterest: "67052.33", // 500,000 − 432,947.67
    scheduleRows: 5,
    schedule: fa14Rows,
    entries: [
      entry(
        "initialRecognition",
        debit("rightOfUseAsset", "442947.67"),
        credit("leaseLiability", "432947.67"),
        credit("bank", "10000.00"),
      ),
      entry(
        "firstInterest",
        debit("financeCost", "21647.38"),
        credit("leaseLiability", "21647.38"),
      ),
      entry("firstPayment", debit("leaseLiability", P), credit("bank", P)),
    ],
  },
};
