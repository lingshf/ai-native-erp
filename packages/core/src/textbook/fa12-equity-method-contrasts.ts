// FA-12 (FAMA-30, D1042): the task book's contrasts 1–6 and the widest context, beside
// fa12-equity-method.ts so that file stays short. Every expected value is a hand-calculated
// constant (D841).
import type {
  EquityMethodContrast,
  EquityMethodInvalidExpectation,
  EquityMethodSampleInputs,
} from "./equity-method-types.ts";
import { entry, fa12Entries, fa12EquityMethod } from "./fa12-equity-method.ts";

const base = fa12EquityMethod;
const { acquisition, bargainGain, oci, dividends, netIncome } = fa12Entries;

/** Contrast 5's inputs and their refusal: a dividend share of 6,000,000 takes the carrying below zero. */
export const fa12OutOfRange: {
  readonly inputs: EquityMethodSampleInputs;
  readonly expected: EquityMethodInvalidExpectation;
} = {
  // 3,600,000 + 150,000 − 20,000,000 × 30 % = −2,250,000 before income
  inputs: { ...base.inputs, investeeDividends: "20000000.00" },
  expected: { status: "invalid", issues: [{ path: [], code: "negative_before_income" }] },
};

/** The task book's contrasts 1–4 and 6 (shown layer); 5 is `fa12OutOfRange`. */
export const fa12Contrasts: {
  readonly implicit: EquityMethodContrast;
  readonly loss: EquityMethodContrast;
  readonly excessLoss: EquityMethodContrast;
  readonly halfCent: EquityMethodContrast;
  readonly equal: EquityMethodContrast;
} = {
  // 1. Cost 4,000,000 > 3,600,000: 400,000 goodwill stays inside the cost; no bargain entry.
  implicit: {
    inputs: { ...base.inputs, cost: "4000000.00" },
    expected: {
      ...base.expected,
      goodwillEffect: "implicit",
      bargainGain: "0.00",
      implicitGoodwill: "400000.00",
      initialCarrying: "4000000.00",
      carryingBeforeIncome: "3910000.00", // 4,000,000 + 150,000 − 240,000
      endingCarrying: "4510000.00",
      components: { cost: "4000000.00", incomeAdjustment: "360000.00", oci: "150000.00" },
      profitImpact: "600000.00",
      costMethod: { carrying: "4000000.00", investmentIncome: "240000.00" },
      entries: [entry("acquisition", "ltiCost", "bank", "4000000.00"), oci, dividends, netIncome],
    },
  },
  // 2. A loss of 1,000,000: −300,000 recognised in full; the entry's sides swap.
  loss: {
    inputs: { ...base.inputs, investeeNetIncome: "-1000000.00" },
    expected: {
      ...base.expected,
      incomeShare: "-300000.00",
      recognizedIncome: "-300000.00",
      endingCarrying: "3210000.00", // 3,510,000 − 300,000
      components: { cost: "3600000.00", incomeAdjustment: "-540000.00", oci: "150000.00" },
      profitImpact: "300000.00", // 600,000 − 300,000
      entries: [
        acquisition,
        bargainGain,
        oci,
        dividends,
        entry("netIncome", "investmentIncome", "ltiIncomeAdjustment", "300000.00"),
      ],
    },
  },
  // 3. A loss of 15,000,000: −4,500,000, recognised only down to zero; 990,000 memorandum only.
  excessLoss: {
    inputs: { ...base.inputs, investeeNetIncome: "-15000000.00" },
    expected: {
      ...base.expected,
      incomeShare: "-4500000.00",
      recognizedIncome: "-3510000.00",
      unrecognizedLoss: "990000.00", // 4,500,000 − 3,510,000
      endingCarrying: "0.00",
      components: { cost: "3600000.00", incomeAdjustment: "-3750000.00", oci: "150000.00" },
      profitImpact: "-2910000.00", // 600,000 − 3,510,000
      entries: [
        acquisition,
        bargainGain,
        oci,
        dividends,
        entry("netIncome", "investmentIncome", "ltiIncomeAdjustment", "3510000.00"),
      ],
    },
  },
  // 4. Half cents: 0.075 → 0.08, −0.005 → −0.01, 0.015 → 0.02, 0.005 → 0.01 (away from zero).
  halfCent: {
    inputs: {
      cost: "0.05",
      investeeFairNetAssets: "0.15",
      ownershipPercent: "50.00",
      investeeNetIncome: "0.01",
      investeeOci: "-0.01",
      investeeDividends: "0.03",
    },
    expected: {
      status: "ok",
      shareOfFairValue: "0.08",
      goodwillEffect: "bargain",
      bargainGain: "0.03",
      implicitGoodwill: "0.00",
      initialCarrying: "0.08",
      ociShare: "-0.01",
      dividendShare: "0.02",
      carryingBeforeIncome: "0.05", // 0.08 − 0.01 − 0.02
      incomeShare: "0.01",
      recognizedIncome: "0.01",
      unrecognizedLoss: "0.00",
      endingCarrying: "0.06",
      components: { cost: "0.08", incomeAdjustment: "-0.01", oci: "-0.01" },
      profitImpact: "0.04", // 0.03 + 0.01
      costMethod: { carrying: "0.05", investmentIncome: "0.02" },
      entries: [
        entry("acquisition", "ltiCost", "bank", "0.05"),
        entry("bargainGain", "ltiCost", "nonOperatingIncome", "0.03"),
        entry("oci", "oci", "ltiOci", "0.01"),
        entry("dividends", "dividendsReceivable", "ltiIncomeAdjustment", "0.02"),
        entry("netIncome", "ltiIncomeAdjustment", "investmentIncome", "0.01"),
      ],
    },
  },
  // 6. Cost equals the share: neither goodwill nor bargain; no bargain entry.
  equal: {
    inputs: { ...base.inputs, cost: "3600000.00" },
    expected: {
      ...base.expected,
      goodwillEffect: "none",
      bargainGain: "0.00",
      profitImpact: "600000.00",
      costMethod: { carrying: "3600000.00", investmentIncome: "240000.00" },
      entries: [entry("acquisition", "ltiCost", "bank", "3600000.00"), oci, dividends, netIncome],
    },
  },
};

/** The longest context for the D990 length table: five entries with the most digits. */
export const fa12Widest: EquityMethodContrast = {
  inputs: {
    cost: "100000000.00",
    investeeFairNetAssets: "999999999.99",
    ownershipPercent: "50.00",
    investeeNetIncome: "999999999.99",
    investeeOci: "999999999.99",
    investeeDividends: "999999999.99",
  },
  expected: {
    status: "ok",
    shareOfFairValue: "500000000.00", // 499,999,999.995 rounds up
    goodwillEffect: "bargain",
    bargainGain: "400000000.00",
    implicitGoodwill: "0.00",
    initialCarrying: "500000000.00",
    ociShare: "500000000.00",
    dividendShare: "500000000.00",
    carryingBeforeIncome: "500000000.00",
    incomeShare: "500000000.00",
    recognizedIncome: "500000000.00",
    unrecognizedLoss: "0.00",
    endingCarrying: "1000000000.00",
    components: { cost: "500000000.00", incomeAdjustment: "0.00", oci: "500000000.00" },
    profitImpact: "900000000.00",
    costMethod: { carrying: "100000000.00", investmentIncome: "500000000.00" },
    entries: [
      entry("acquisition", "ltiCost", "bank", "100000000.00"),
      entry("bargainGain", "ltiCost", "nonOperatingIncome", "400000000.00"),
      entry("oci", "ltiOci", "oci", "500000000.00"),
      entry("dividends", "dividendsReceivable", "ltiIncomeAdjustment", "500000000.00"),
      entry("netIncome", "ltiIncomeAdjustment", "investmentIncome", "500000000.00"),
    ],
  },
};
