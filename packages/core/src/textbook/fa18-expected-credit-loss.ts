// FA-18 (FAMA-36, D1070): FA-15's bond held to collect, assessed at the end of periods 1–4 as
// stage 1 (8,000.00), stage 2 (45,000.00), stage 3 (200,000.00) and stage 3 (230,000.00). The gross
// carrying amounts are FA-15's hand-calculated rows; every other column, the totals and the entries
// are hand-calculated constants too, never computed by the system under test (D841). Own data in
// the style of textbook examples.
import type {
  ExpectedCreditLossEntryExpectation,
  ExpectedCreditLossLineExpectation,
  ExpectedCreditLossRowExpectation,
  ExpectedCreditLossSampleAssessment,
  ExpectedCreditLossSampleStep,
  ExpectedCreditLossScenario,
} from "./expected-credit-loss-types.ts";
import { fa15DebtInvestment } from "./fa15-debt-investment.ts";

type Account = ExpectedCreditLossLineExpectation["account"];
const line =
  (side: ExpectedCreditLossLineExpectation["side"]) =>
  (account: Account, amount: string): ExpectedCreditLossLineExpectation => ({
    side,
    account,
    amount,
  });
/** A debit line and a credit line. */
export const debit = line("debit");
export const credit = line("credit");
/** One preview entry: its step and its lines, debits first. */
export const entry = (
  step: ExpectedCreditLossSampleStep,
  ...lines: ExpectedCreditLossLineExpectation[]
): ExpectedCreditLossEntryExpectation => ({ step, lines });
/** An impairment charged: debit the loss, credit the allowance. */
export const charged = (step: ExpectedCreditLossSampleStep, amount: string) =>
  entry(step, debit("creditImpairmentLoss", amount), credit("lossAllowance", amount));
/** An impairment reversed: debit the allowance, credit the loss. */
export const reversed = (step: ExpectedCreditLossSampleStep, amount: string) =>
  entry(step, debit("lossAllowance", amount), credit("creditImpairmentLoss", amount));
/** Assessments of `[stage, expected loss]` pairs. */
export const assessed = (
  ...pairs: readonly (readonly [number, string])[]
): ExpectedCreditLossSampleAssessment[] =>
  pairs.map(([stage, expectedLoss]) => ({ stage: String(stage), expectedLoss }));

/** The period's gross interest, interest income, unwinding, expected loss and impairment. */
type PeriodFigures = readonly [string, string, string, string, string];
/** The period's closing gross carrying amount and amortised cost. */
type ClosingFigures = readonly [string, string];
const row =
  (interestBasis: ExpectedCreditLossRowExpectation["interestBasis"]) =>
  (
    period: number,
    stage: number,
    interestBasisAmount: string,
    [grossInterest, interestIncome, allowanceUnwinding, expectedLoss, impairment]: PeriodFigures,
    [closingGross, amortisedCost]: ClosingFigures,
  ): ExpectedCreditLossRowExpectation => ({
    period,
    stage,
    interestBasis,
    interestBasisAmount,
    grossInterest,
    interestIncome,
    allowanceUnwinding,
    expectedLoss,
    impairment,
    closingGross,
    amortisedCost,
  });
/** A period earning on the gross carrying amount (the stage before was 1 or 2). */
export const onGross = row("grossCarrying");
/** A period earning on the amortised cost (the stage before was 3). */
export const onAmortisedCost = row("amortisedCost");

const FA15 = fa15DebtInvestment.expected;
/** FA-15's five inputs, shared by FA-18 and most of its contrasts. */
export const fa15Bond = fa15DebtInvestment.inputs;
const C = FA15.couponCash;
/** The bond's figures, the same for every contrast on FA-15's bond. */
export const fa15BondHead = {
  status: "ok",
  initialAmount: FA15.initialAmount,
  couponCash: C,
  effectiveRatePercent: FA15.effectiveRatePercent,
} as const;
/** Period 1's interest entry on the gross carrying amount: FA-15's first interest entry. */
export const fa15FirstInterest = entry(
  "firstInterest",
  debit("interestReceivable", C),
  debit("debtInvestmentAdjustment", "40953.19"),
  credit("investmentIncome", "99953.19"),
);
/** Periods 1–3 of the sample: stages 1, 2, 3 on the gross carrying amount. */
export const fa18FirstRows = [
  // Amortised cost 1,032,953.19 = 1,040,953.19 − 8,000.00.
  onGross(
    1,
    1,
    "1000000.00",
    ["99953.19", "99953.19", "0.00", "8000.00", "8000.00"],
    ["1040953.19", "1032953.19"],
  ),
  // Impairment 37,000.00 = 45,000 − 8,000.
  onGross(
    2,
    2,
    "1040953.19",
    ["104046.58", "104046.58", "0.00", "45000.00", "37000.00"],
    ["1085999.77", "1040999.77"],
  ),
  // Impairment 155,000.00 = 200,000 − 45,000.
  onGross(
    3,
    3,
    "1085999.77",
    ["108549.14", "108549.14", "0.00", "200000.00", "155000.00"],
    ["1135548.91", "935548.91"],
  ),
] as const;
/** Period 4's interest on 935,548.91: 935,548.91 × k = 93,511.09; 113,501.74 − 93,511.09 unwinds. */
export const fa18LastInterest = entry(
  "lastInterest",
  debit("interestReceivable", C),
  debit("debtInvestmentAdjustment", "54501.74"),
  credit("investmentIncome", "93511.09"),
  credit("lossAllowance", "19990.65"),
);

export const fa18ExpectedCreditLoss: ExpectedCreditLossScenario = {
  id: "FA-18",
  title: "债权投资减值（三阶段）/ Debt investment impairment: three stages",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["金融工具"] }],
  inputs: {
    ...fa15Bond,
    assessments: assessed([1, "8000.00"], [2, "45000.00"], [3, "200000.00"], [3, "230000.00"]),
  },
  expected: {
    ...fa15BondHead,
    assessmentRows: 4,
    rows: [
      ...fa18FirstRows,
      // Impairment 10,009.35 = 230,000 − 200,000 − 19,990.65.
      onAmortisedCost(
        4,
        3,
        "935548.91",
        ["113501.74", "93511.09", "19990.65", "230000.00", "10009.35"],
        ["1190050.65", "960050.65"],
      ),
    ],
    totalGrossInterest: "426050.65",
    totalInterestIncome: "406060.00", // 426,050.65 − 19,990.65
    totalImpairment: "210009.35", // 8,000 + 37,000 + 155,000 + 10,009.35
    profitOrLoss: "196050.65", // 426,050.65 − 230,000.00
    closingGross: "1190050.65",
    closingLossAllowance: "230000.00",
    closingAmortisedCost: "960050.65",
    entries: [
      fa15FirstInterest,
      charged("firstImpairment", "8000.00"),
      fa18LastInterest,
      charged("lastImpairment", "10009.35"),
    ],
  },
};
