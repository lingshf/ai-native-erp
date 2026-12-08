// FA-16 (FAMA-34, D1059): the task book's contrasts 1–5, all on FA-15's bond; the other bonds'
// contrasts are in fa16-fvoci-debt-other-bonds.ts. Every expected value is a hand-calculated
// constant (D841); rows 1..d are FA-15's hand-calculated rows of the same bond.
import {
  credit,
  debit,
  disposalOf,
  entry,
  fa15Bond,
  fa15Rows,
  fa16BondEntries,
  fa16FvociDebt,
  fairValueDown,
  fairValueUp,
  reclassifiedGain,
  reclassifiedLoss,
  withFairValue,
} from "./fa16-fvoci-debt.ts";
import type { FvociDebtContrast, FvociDebtExpectation } from "./fvoci-debt-types.ts";

const FA16 = fa16FvociDebt.expected;
const head = (
  totalInterestIncome: string,
  scheduleRows: number,
): Pick<FvociDebtExpectation, "totalInterestIncome" | "scheduleRows"> => ({
  totalInterestIncome,
  scheduleRows,
});
const sameBond = {
  status: "ok",
  initialAmount: FA16.initialAmount,
  interestAdjustment: FA16.interestAdjustment,
  couponCash: FA16.couponCash,
  effectiveRatePercent: FA16.effectiveRatePercent,
} as const;
const sampleDisposal = FA16.entries.slice(-2);

export const fa16Contrasts: Record<
  "negativeMidway" | "soldAfterOne" | "heldToMaturity" | "atAmortisedCost" | "zeroFairValue",
  FvociDebtContrast
> = {
  // 1. A negative balance midway: the total gain still depends only on the price.
  negativeMidway: {
    inputs: { ...fa16FvociDebt.inputs, fairValues: ["1050000.00", "1080000.00"] },
    expected: {
      ...FA16,
      schedule: [
        withFairValue(fa15Rows[0], "1050000.00", "9046.81", "9046.81"),
        withFairValue(fa15Rows[1], "1080000.00", "-15046.58", "-5999.77"),
        withFairValue(fa15Rows[2], "1150000.00", "20450.86", "14451.09"),
      ],
      entries: [
        ...fa16BondEntries,
        fairValueUp("firstFairValueChange", "9046.81"),
        fairValueUp("disposalFairValueChange", "20450.86"),
        ...sampleDisposal,
      ],
    },
  },
  // 2. Sold at the end of period 1: no fair values and no first fair-value entry.
  soldAfterOne: {
    inputs: { ...fa15Bond, disposalPeriod: "1", fairValues: [], disposalPrice: "1045000.00" },
    expected: {
      ...sameBond,
      ...head("99953.19", 1),
      schedule: [withFairValue(fa15Rows[0], "1045000.00", "4046.81", "4046.81")],
      disposal: disposalOf(1, "1045000.00", "1040953.19", "4046.81"),
      entries: [
        ...fa16BondEntries,
        fairValueUp("disposalFairValueChange", "4046.81"),
        entry(
          "disposal",
          debit("bank", "1045000.00"),
          debit("fvociDebtAdjustment", "209046.81"), // 1,250,000 − 1,040,953.19
          credit("fvociDebtCost", "1250000.00"),
          credit("fvociDebtFairValueChange", "4046.81"),
        ),
        reclassifiedGain("4046.81"),
      ],
    },
  },
  // 3. Held to maturity: sold at face value at the end of period 5; nothing is reclassified.
  heldToMaturity: {
    inputs: {
      ...fa15Bond,
      disposalPeriod: "5",
      fairValues: ["1050000.00", "1100000.00", "1120000.00", "1240000.00"],
      disposalPrice: "1250000.00",
    },
    expected: {
      ...sameBond,
      ...head("545000.00", 5), // FA-15's total
      schedule: [
        withFairValue(fa15Rows[0], "1050000.00", "9046.81", "9046.81"),
        withFairValue(fa15Rows[1], "1100000.00", "4953.42", "14000.23"),
        withFairValue(fa15Rows[2], "1120000.00", "-29549.14", "-15548.91"),
        withFairValue(fa15Rows[3], "1240000.00", "65498.26", "49949.35"),
        withFairValue(fa15Rows[4], "1250000.00", "-49949.35", "0.00"),
      ],
      disposal: disposalOf(5, "1250000.00", "1250000.00", "0.00"),
      entries: [
        ...fa16BondEntries,
        fairValueUp("firstFairValueChange", "9046.81"),
        fairValueDown("disposalFairValueChange", "49949.35"),
        entry("disposal", debit("bank", "1250000.00"), credit("fvociDebtCost", "1250000.00")),
      ],
    },
  },
  // 4. Fair value equal to amortised cost every period: no fair-value or reclassification entry.
  atAmortisedCost: {
    inputs: {
      ...fa15Bond,
      disposalPeriod: "3",
      fairValues: ["1040953.19", "1085999.77"],
      disposalPrice: "1135548.91",
    },
    expected: {
      ...FA16,
      schedule: [
        withFairValue(fa15Rows[0], "1040953.19", "0.00", "0.00"),
        withFairValue(fa15Rows[1], "1085999.77", "0.00", "0.00"),
        withFairValue(fa15Rows[2], "1135548.91", "0.00", "0.00"),
      ],
      disposal: disposalOf(3, "1135548.91", "1135548.91", "0.00"),
      entries: [
        ...fa16BondEntries,
        entry(
          "disposal",
          debit("bank", "1135548.91"),
          debit("fvociDebtAdjustment", "114451.09"),
          credit("fvociDebtCost", "1250000.00"),
        ),
      ],
    },
  },
  // 5. Fair value zero: the carrying amount is 0.00 each period and the sale has no bank line.
  zeroFairValue: {
    inputs: { ...fa15Bond, disposalPeriod: "2", fairValues: ["0.00"], disposalPrice: "0.00" },
    expected: {
      ...sameBond,
      ...head("203999.77", 2), // 99,953.19 + 104,046.58
      schedule: [
        withFairValue(fa15Rows[0], "0.00", "-1040953.19", "-1040953.19"),
        withFairValue(fa15Rows[1], "0.00", "-45046.58", "-1085999.77"),
      ],
      disposal: disposalOf(2, "0.00", "1085999.77", "-1085999.77"),
      entries: [
        ...fa16BondEntries,
        fairValueDown("firstFairValueChange", "1040953.19"),
        fairValueDown("disposalFairValueChange", "45046.58"),
        entry(
          "disposal",
          debit("fvociDebtAdjustment", "164000.23"), // 1,250,000 − 1,085,999.77
          debit("fvociDebtFairValueChange", "1085999.77"),
          credit("fvociDebtCost", "1250000.00"),
        ),
        reclassifiedLoss("1085999.77"),
      ],
    },
  },
};
