// FA-16 (FAMA-34, D1059): the contrasts on other bonds than FA-15's: a premium (6 and the review's
// counterexample 10), the rate's upper bound (7) and the `ok` neighbour of the negative-rate refusal
// (FAMA-33's zero-rate contrast 4 sold after one period). Every expected value is a hand-calculated
// constant (D841); rows 1..d are FAMA-33's hand-calculated rows of the same bond.
import { fa15Contrasts } from "./fa15-debt-investment-contrasts.ts";
import {
  credit,
  debit,
  disposalOf,
  entry,
  fairValueDown,
  fairValueUp,
  reclassifiedLoss,
  withFairValue,
} from "./fa16-fvoci-debt.ts";
import type { FvociDebtContrast } from "./fvoci-debt-types.ts";

const premium = fa15Contrasts.premium;
const premiumRows = premium.expected.schedule;
const premiumHead = {
  status: "ok",
  initialAmount: "104000.00",
  interestAdjustment: "4000.00",
  couponCash: "6000.00",
  effectiveRatePercent: "5.0742",
  totalInterestIncome: "10517.67", // 5,277.17 + 5,240.50
  scheduleRows: 2,
} as const;
const premiumEntries = [
  entry(
    "initialRecognition",
    debit("fvociDebtCost", "100000.00"),
    debit("fvociDebtAdjustment", "4000.00"),
    credit("bank", "104000.00"),
  ),
  entry(
    "firstInterest",
    debit("interestReceivable", "6000.00"),
    credit("investmentIncome", "5277.17"),
    credit("fvociDebtAdjustment", "722.83"),
  ),
  entry("firstCoupon", debit("bank", "6000.00"), credit("interestReceivable", "6000.00")),
];
/** Contrasts 6 and 10 sell at 101,500.00 below the amortised cost 102,517.67. */
const premiumSale = [
  entry(
    "disposal",
    debit("bank", "101500.00"),
    debit("fvociDebtFairValueChange", "1017.67"),
    credit("fvociDebtCost", "100000.00"),
    credit("fvociDebtAdjustment", "2517.67"), // 102,517.67 − 100,000
  ),
  reclassifiedLoss("1017.67"),
];
const premiumInputs = (firstFairValue: string) => ({
  ...premium.inputs,
  disposalPeriod: "2",
  fairValues: [firstFairValue],
  disposalPrice: "101500.00",
});

const zeroRate = fa15Contrasts.zeroRate;
const atLimit = fa15Contrasts.rateAtLimit;

export const fa16OtherBonds: Record<
  "premiumNegative" | "rateAtLimit" | "premiumZeroFairValue" | "zeroRateOneSale",
  FvociDebtContrast
> = {
  // 6. A premium sold with a negative accumulated OCI: the reclassification is reversed.
  premiumNegative: {
    inputs: premiumInputs("102000.00"),
    expected: {
      ...premiumHead,
      schedule: [
        withFairValue(premiumRows[0], "102000.00", "-1277.17", "-1277.17"), // − 103,277.17
        withFairValue(premiumRows[1], "101500.00", "259.50", "-1017.67"), // − 102,517.67
      ],
      disposal: disposalOf(2, "101500.00", "102517.67", "-1017.67"),
      entries: [
        ...premiumEntries,
        fairValueDown("firstFairValueChange", "1277.17"),
        fairValueUp("disposalFairValueChange", "259.50"),
        ...premiumSale,
      ],
    },
  },
  // 7. The rate's upper bound, k = 10^18, sold after one period at 60.00.
  rateAtLimit: {
    inputs: { ...atLimit.inputs, disposalPeriod: "1", fairValues: [], disposalPrice: "60.00" },
    expected: {
      status: "ok",
      initialAmount: "50.00",
      interestAdjustment: "-50.00",
      couponCash: "0.00",
      effectiveRatePercent: "100.0000",
      totalInterestIncome: "50.00",
      scheduleRows: 1,
      schedule: [withFairValue(atLimit.expected.schedule[0], "60.00", "-40.00", "-40.00")],
      disposal: disposalOf(1, "60.00", "100.00", "-40.00"),
      entries: [
        entry(
          "initialRecognition",
          debit("fvociDebtCost", "100.00"),
          credit("fvociDebtAdjustment", "50.00"),
          credit("bank", "50.00"),
        ),
        entry(
          "firstInterest",
          debit("fvociDebtAdjustment", "50.00"),
          credit("investmentIncome", "50.00"),
        ),
        fairValueDown("disposalFairValueChange", "40.00"),
        entry(
          "disposal",
          debit("bank", "60.00"),
          debit("fvociDebtFairValueChange", "40.00"),
          credit("fvociDebtCost", "100.00"),
        ),
        reclassifiedLoss("40.00"),
      ],
    },
  },
  // 10. The review's counterexample: contrast 6 with a zero fair value after period 1. No
  // carrying amount is negative; the sale and the gain are contrast 6's.
  premiumZeroFairValue: {
    inputs: premiumInputs("0.00"),
    expected: {
      ...premiumHead,
      schedule: [
        withFairValue(premiumRows[0], "0.00", "-103277.17", "-103277.17"),
        withFairValue(premiumRows[1], "101500.00", "102259.50", "-1017.67"),
      ],
      disposal: disposalOf(2, "101500.00", "102517.67", "-1017.67"),
      entries: [
        ...premiumEntries,
        fairValueDown("firstFairValueChange", "103277.17"),
        fairValueUp("disposalFairValueChange", "102259.50"),
        ...premiumSale,
      ],
    },
  },
  // Contrast 8's `ok` neighbour: FAMA-33's zero-rate contrast 4, sold after one period at 100,000.
  zeroRateOneSale: {
    inputs: { ...zeroRate.inputs, disposalPeriod: "1", fairValues: [], disposalPrice: "100000.00" },
    expected: {
      status: "ok",
      initialAmount: "120000.00",
      interestAdjustment: "20000.00",
      couponCash: "4000.00",
      effectiveRatePercent: "0.0000",
      totalInterestIncome: "0.00",
      scheduleRows: 1,
      schedule: [
        withFairValue(zeroRate.expected.schedule[0], "100000.00", "-16000.00", "-16000.00"),
      ],
      disposal: disposalOf(1, "100000.00", "116000.00", "-16000.00"),
      entries: [
        entry(
          "initialRecognition",
          debit("fvociDebtCost", "100000.00"),
          debit("fvociDebtAdjustment", "20000.00"),
          credit("bank", "120000.00"),
        ),
        entry(
          "firstInterest",
          debit("interestReceivable", "4000.00"),
          credit("fvociDebtAdjustment", "4000.00"),
        ),
        entry("firstCoupon", debit("bank", "4000.00"), credit("interestReceivable", "4000.00")),
        fairValueDown("disposalFairValueChange", "16000.00"),
        entry(
          "disposal",
          debit("bank", "100000.00"),
          debit("fvociDebtFairValueChange", "16000.00"),
          credit("fvociDebtCost", "100000.00"),
          credit("fvociDebtAdjustment", "16000.00"), // 116,000 − 100,000
        ),
        reclassifiedLoss("16000.00"),
      ],
    },
  },
};
