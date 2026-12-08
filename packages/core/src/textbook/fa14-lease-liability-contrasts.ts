// FA-14 (FAMA-32, D1047): the task book's contrasts 1–6 and the widest context, beside
// fa14-lease-liability.ts so that file stays short. Every expected value is a hand-calculated
// constant (D841).
import type {
  LeaseLiabilityContrast,
  LeaseLiabilitySampleInputs,
  LeaseScheduleRowExpectation,
} from "./lease-liability-types.ts";
import { credit, debit, entry, fa14LeaseLiability, fa14Rows, row } from "./fa14-lease-liability.ts";

const base = fa14LeaseLiability;
const P = "100000.00";
const firstPayment = (amount: string) =>
  entry("firstPayment", debit("leaseLiability", amount), credit("bank", amount));

/** Runs of identical rows as [first period, last period, opening, interest, closing]. */
type Run = readonly [number, number, string, string, string];
const expand = (payment: string, runs: readonly Run[]): LeaseScheduleRowExpectation[] =>
  runs.flatMap(([from, to, opening, interest, closing]) =>
    Array.from({ length: to - from + 1 }, (_, i) =>
      row(from + i, opening, interest, payment, closing),
    ),
  );

/**
 * Contrast 6's 60 rows. The closing of row i is the present value at 20 % of the k = 60 − i cents
 * still to come, 5 × (1 − 1.2^−k) cents, rounded: 5 for k ≥ 13, 4 for 7–12, 3 for 4–6, 2 for 2–3,
 * 1 for k = 1 and 0 for none (hand-tabulated); interest = closing − opening + 0.01.
 */
const smallRows = expand("0.01", [
  [1, 47, "0.05", "0.01", "0.05"],
  [48, 48, "0.05", "0.00", "0.04"],
  [49, 53, "0.04", "0.01", "0.04"],
  [54, 54, "0.04", "0.00", "0.03"],
  [55, 56, "0.03", "0.01", "0.03"],
  [57, 57, "0.03", "0.00", "0.02"],
  [58, 58, "0.02", "0.01", "0.02"],
  [59, 59, "0.02", "0.00", "0.01"],
  [60, 60, "0.01", "0.00", "0.00"],
]);

export const fa14Contrasts: {
  readonly inAdvance: LeaseLiabilityContrast;
  readonly zeroRate: LeaseLiabilityContrast;
  readonly onePeriodInArrears: LeaseLiabilityContrast;
  readonly onePeriodInAdvance: LeaseLiabilityContrast;
  readonly halfCent: LeaseLiabilityContrast;
  readonly smallLong: LeaseLiabilityContrast;
} = {
  // 1. Paid at the start: one payment on commencement, four discounted — rows 2–5 of the sample.
  inAdvance: {
    inputs: { ...base.inputs, timing: "start" },
    expected: {
      status: "ok",
      paidAtCommencement: P,
      leaseLiability: "354595.05",
      rightOfUseAsset: "464595.05", // 354,595.05 + 100,000 + 10,000
      totalInterest: "45404.95", // 400,000 − 354,595.05
      scheduleRows: 4,
      schedule: fa14Rows.slice(1).map((r, i) => ({ ...r, period: i + 1 })),
      entries: [
        entry(
          "initialRecognition",
          debit("rightOfUseAsset", "464595.05"),
          credit("leaseLiability", "354595.05"),
          credit("bank", "110000.00"),
        ),
        entry(
          "firstInterest",
          debit("financeCost", "17729.75"),
          credit("leaseLiability", "17729.75"),
        ),
        firstPayment(P),
      ],
    },
  },
  // 2. A zero rate: the liability is the payments' sum and no interest entry appears.
  zeroRate: {
    inputs: { ...base.inputs, ratePercent: "0.00" },
    expected: {
      status: "ok",
      paidAtCommencement: "0.00",
      leaseLiability: "500000.00",
      rightOfUseAsset: "510000.00",
      totalInterest: "0.00",
      scheduleRows: 5,
      schedule: [
        row(1, "500000.00", "0.00", P, "400000.00"),
        row(2, "400000.00", "0.00", P, "300000.00"),
        row(3, "300000.00", "0.00", P, "200000.00"),
        row(4, "200000.00", "0.00", P, "100000.00"),
        row(5, "100000.00", "0.00", P, "0.00"),
      ],
      entries: [
        entry(
          "initialRecognition",
          debit("rightOfUseAsset", "510000.00"),
          credit("leaseLiability", "500000.00"),
          credit("bank", "10000.00"),
        ),
        firstPayment(P),
      ],
    },
  },
  // 3. One period in arrears: 100,000 / 1.05 = 95,238.095… → 95,238.10; interest 4,761.90, not
  // the 4,761.91 of opening × rate.
  onePeriodInArrears: {
    inputs: { ...base.inputs, periods: "1" },
    expected: {
      status: "ok",
      paidAtCommencement: "0.00",
      leaseLiability: "95238.10",
      rightOfUseAsset: "105238.10",
      totalInterest: "4761.90",
      scheduleRows: 1,
      schedule: [row(1, "95238.10", "4761.90", P, "0.00")],
      entries: [
        entry(
          "initialRecognition",
          debit("rightOfUseAsset", "105238.10"),
          credit("leaseLiability", "95238.10"),
          credit("bank", "10000.00"),
        ),
        entry(
          "firstInterest",
          debit("financeCost", "4761.90"),
          credit("leaseLiability", "4761.90"),
        ),
        firstPayment(P),
      ],
    },
  },
  // 4. One period in advance: nothing is unpaid, so there is no liability and no schedule.
  onePeriodInAdvance: {
    inputs: { ...base.inputs, periods: "1", timing: "start" },
    expected: {
      status: "ok",
      paidAtCommencement: P,
      leaseLiability: "0.00",
      rightOfUseAsset: "110000.00",
      totalInterest: "0.00",
      scheduleRows: 0,
      schedule: [],
      entries: [
        entry(
          "initialRecognition",
          debit("rightOfUseAsset", "110000.00"),
          credit("bank", "110000.00"),
        ),
      ],
    },
  },
  // 5. Half a cent: 0.03 / 1.2 = 1/40 = 0.025 → 0.03; interest 0.00 − 0.03 + 0.03 = 0.00.
  halfCent: {
    inputs: {
      payment: "0.03",
      periods: "1",
      ratePercent: "20.00",
      timing: "end",
      initialDirectCosts: "0.00",
    },
    expected: {
      status: "ok",
      paidAtCommencement: "0.00",
      leaseLiability: "0.03",
      rightOfUseAsset: "0.03",
      totalInterest: "0.00",
      scheduleRows: 1,
      schedule: [row(1, "0.03", "0.00", "0.03", "0.00")],
      entries: [
        entry(
          "initialRecognition",
          debit("rightOfUseAsset", "0.03"),
          credit("leaseLiability", "0.03"),
        ),
        firstPayment("0.03"),
      ],
    },
  },
  // 6. One cent for 60 periods at 20 %: interest is only ever 0.00 or 0.01, never negative.
  smallLong: {
    inputs: {
      payment: "0.01",
      periods: "60",
      ratePercent: "20.00",
      timing: "end",
      initialDirectCosts: "0.00",
    },
    expected: {
      status: "ok",
      paidAtCommencement: "0.00",
      leaseLiability: "0.05",
      rightOfUseAsset: "0.05",
      totalInterest: "0.55", // 0.60 − 0.05
      scheduleRows: 60,
      schedule: smallRows,
      entries: [
        entry(
          "initialRecognition",
          debit("rightOfUseAsset", "0.05"),
          credit("leaseLiability", "0.05"),
        ),
        entry("firstInterest", debit("financeCost", "0.01"), credit("leaseLiability", "0.01")),
        firstPayment("0.01"),
      ],
    },
  },
};

/** The longest context for the D990 length table: every field at its limit, paid in advance. */
export const fa14Widest: {
  readonly inputs: LeaseLiabilitySampleInputs;
  readonly expected: {
    readonly leaseLiability: string;
    readonly rightOfUseAsset: string;
    readonly totalInterest: string;
    readonly scheduleRows: number;
    readonly lastRow: LeaseScheduleRowExpectation;
  };
} = {
  inputs: {
    payment: "999999999.99",
    periods: "60",
    ratePercent: "20.00",
    timing: "start",
    initialDirectCosts: "999999999.99",
  },
  expected: {
    leaseLiability: "4999893517.88", // 59 payments unpaid
    rightOfUseAsset: "6999893517.86", // + 999,999,999.99 paid + 999,999,999.99 direct costs
    totalInterest: "54000106481.53", // 59 × 999,999,999.99 − 4,999,893,517.88
    scheduleRows: 59,
    // 999,999,999.99 / 1.2 = 833,333,333.325 → .33; interest 0 − 833,333,333.33 + 999,999,999.99
    lastRow: row(59, "833333333.33", "166666666.66", "999999999.99", "0.00"),
  },
};
