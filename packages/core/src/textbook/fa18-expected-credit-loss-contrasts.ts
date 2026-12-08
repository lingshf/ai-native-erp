// FA-18 (FAMA-36, D1070): the task book's contrasts 1–5 on FA-15's bond; the refusals and the
// widest set are in fa18-expected-credit-loss-limits.ts. Every expected value is a hand-calculated
// constant (D841); the gross carrying amounts are FA-15's hand-calculated rows of the same bond.
import type { ExpectedCreditLossContrast } from "./expected-credit-loss-types.ts";
import {
  assessed,
  charged,
  fa15Bond,
  fa15BondHead,
  fa15FirstInterest,
  fa18FirstRows,
  fa18LastInterest,
  onAmortisedCost,
  onGross,
  reversed,
} from "./fa18-expected-credit-loss.ts";

const [first, second, third] = fa18FirstRows;
const sampleFirstEntries = [fa15FirstInterest, charged("firstImpairment", "8000.00")];

export const fa18Contrasts: Record<
  "backToStageTwo" | "stageOneOnly" | "oneStageThree" | "twoStageThree" | "lossAtCarrying",
  ExpectedCreditLossContrast
> = {
  // 1. Period 4 back to stage 2 at 60,000.00: still earns on the amortised cost (stage 3 before).
  backToStageTwo: {
    inputs: {
      ...fa15Bond,
      assessments: assessed([1, "8000.00"], [2, "45000.00"], [3, "200000.00"], [2, "60000.00"]),
    },
    expected: {
      ...fa15BondHead,
      assessmentRows: 4,
      rows: [
        first,
        second,
        third,
        // Impairment −159,990.65 = 60,000 − 200,000 − 19,990.65.
        onAmortisedCost(
          4,
          2,
          "935548.91",
          ["113501.74", "93511.09", "19990.65", "60000.00", "-159990.65"],
          ["1190050.65", "1130050.65"],
        ),
      ],
      totalGrossInterest: "426050.65",
      totalInterestIncome: "406060.00",
      totalImpairment: "40009.35", // 8,000 + 37,000 + 155,000 − 159,990.65
      profitOrLoss: "366050.65", // 426,050.65 − 60,000.00
      closingGross: "1190050.65",
      closingLossAllowance: "60000.00",
      closingAmortisedCost: "1130050.65",
      entries: [...sampleFirstEntries, fa18LastInterest, reversed("lastImpairment", "159990.65")],
    },
  },
  // 2. Stage 1 throughout: income is FA-15's, the unwinding nil, the allowance falls back to 0.
  stageOneOnly: {
    inputs: {
      ...fa15Bond,
      assessments: assessed([1, "8000.00"], [1, "6000.00"], [1, "6000.00"], [1, "0.00"]),
    },
    expected: {
      ...fa15BondHead,
      assessmentRows: 4,
      rows: [
        first,
        onGross(
          2,
          1,
          "1040953.19",
          ["104046.58", "104046.58", "0.00", "6000.00", "-2000.00"],
          ["1085999.77", "1079999.77"],
        ),
        onGross(
          3,
          1,
          "1085999.77",
          ["108549.14", "108549.14", "0.00", "6000.00", "0.00"],
          ["1135548.91", "1129548.91"],
        ),
        onGross(
          4,
          1,
          "1135548.91",
          ["113501.74", "113501.74", "0.00", "0.00", "-6000.00"],
          ["1190050.65", "1190050.65"],
        ),
      ],
      totalGrossInterest: "426050.65",
      totalInterestIncome: "426050.65",
      totalImpairment: "0.00",
      profitOrLoss: "426050.65",
      closingGross: "1190050.65",
      closingLossAllowance: "0.00",
      closingAmortisedCost: "1190050.65",
      entries: [
        ...sampleFirstEntries,
        {
          step: "lastInterest",
          lines: [
            { side: "debit", account: "interestReceivable", amount: "59000.00" },
            { side: "debit", account: "debtInvestmentAdjustment", amount: "54501.74" },
            { side: "credit", account: "investmentIncome", amount: "113501.74" },
          ],
        },
        reversed("lastImpairment", "6000.00"),
      ],
    },
  },
  // 3. One period, stage 3 at 300,000.00: only period 1's two entries.
  oneStageThree: {
    inputs: { ...fa15Bond, assessments: assessed([3, "300000.00"]) },
    expected: {
      ...fa15BondHead,
      assessmentRows: 1,
      rows: [
        onGross(
          1,
          3,
          "1000000.00",
          ["99953.19", "99953.19", "0.00", "300000.00", "300000.00"],
          ["1040953.19", "740953.19"],
        ),
      ],
      totalGrossInterest: "99953.19",
      totalInterestIncome: "99953.19",
      totalImpairment: "300000.00",
      profitOrLoss: "-200046.81", // 99,953.19 − 300,000.00
      closingGross: "1040953.19",
      closingLossAllowance: "300000.00",
      closingAmortisedCost: "740953.19",
      entries: [fa15FirstInterest, charged("firstImpairment", "300000.00")],
    },
  },
  // 4. Two periods at stage 3, 300,000.00 each: the unchanged allowance still reverses 29,985.95.
  twoStageThree: {
    inputs: { ...fa15Bond, assessments: assessed([3, "300000.00"], [3, "300000.00"]) },
    expected: {
      ...fa15BondHead,
      assessmentRows: 2,
      rows: [
        onGross(
          1,
          3,
          "1000000.00",
          ["99953.19", "99953.19", "0.00", "300000.00", "300000.00"],
          ["1040953.19", "740953.19"],
        ),
        onAmortisedCost(
          2,
          3,
          "740953.19",
          ["104046.58", "74060.63", "29985.95", "300000.00", "-29985.95"],
          ["1085999.77", "785999.77"],
        ),
      ],
      totalGrossInterest: "203999.77",
      totalInterestIncome: "174013.82", // 99,953.19 + 74,060.63
      totalImpairment: "270014.05", // 300,000 − 29,985.95
      profitOrLoss: "-96000.23", // 203,999.77 − 300,000.00
      closingGross: "1085999.77",
      closingLossAllowance: "300000.00",
      closingAmortisedCost: "785999.77",
      entries: [
        fa15FirstInterest,
        charged("firstImpairment", "300000.00"),
        {
          step: "lastInterest",
          lines: [
            { side: "debit", account: "interestReceivable", amount: "59000.00" },
            { side: "debit", account: "debtInvestmentAdjustment", amount: "45046.58" },
            { side: "credit", account: "investmentIncome", amount: "74060.63" },
            { side: "credit", account: "lossAllowance", amount: "29985.95" },
          ],
        },
        reversed("lastImpairment", "29985.95"),
      ],
    },
  },
  // 5. One period, stage 1, the allowance equal to the gross carrying amount: amortised cost 0.00.
  lossAtCarrying: {
    inputs: { ...fa15Bond, assessments: assessed([1, "1040953.19"]) },
    expected: {
      ...fa15BondHead,
      assessmentRows: 1,
      rows: [
        onGross(
          1,
          1,
          "1000000.00",
          ["99953.19", "99953.19", "0.00", "1040953.19", "1040953.19"],
          ["1040953.19", "0.00"],
        ),
      ],
      totalGrossInterest: "99953.19",
      totalInterestIncome: "99953.19",
      totalImpairment: "1040953.19",
      profitOrLoss: "-941000.00", // 99,953.19 − 1,040,953.19
      closingGross: "1040953.19",
      closingLossAllowance: "1040953.19",
      closingAmortisedCost: "0.00",
      entries: [fa15FirstInterest, charged("firstImpairment", "1040953.19")],
    },
  },
};
