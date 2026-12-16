// MA-27 (FAMA-65, D1258): financial leverage, total leverage and the EPS indifference point. 丙公司
// expects a contribution margin of 3,000,000.00 and fixed operating costs of 1,400,000.00; it pays
// 200,000.00 interest and 75,000.00 preferred dividends at a 25% tax rate on 1,000,000 shares, and
// raises 2,000,000.00 either by 200,000 new shares at 10 yuan (plan A) or by a 10% loan adding
// 200,000.00 interest (plan B). EBIT 1,600,000.00 is above the indifference point 1,500,000.00,
// so plan B gives the higher EPS. The PO's own data in the style of textbook examples; every
// expected value is a hand-calculated constant checked by an integer-cent script
// (design/tasks/FAMA-65-evidence), never computed by the system under test.
import type {
  FinancialLeverageContrast,
  FinancialLeverageExpectation,
  FinancialLeverageIssueCase,
  FinancialLeverageSampleClaims,
  FinancialLeverageSampleInputs,
  FinancialLeverageSamplePlan,
  FinancialLeverageScenario,
} from "./financial-leverage-types.ts";

export const ma27Inputs = {
  contributionMargin: "3000000.00",
  fixedOperatingCost: "1400000.00",
  existingInterest: "200000.00",
  preferredDividend: "75000.00",
  taxRate: "25.00",
  existingShares: "1000000",
  newShares: "200000",
  newInterest: "200000.00",
} as const satisfies FinancialLeverageSampleInputs;

export type Ma27Change = Partial<FinancialLeverageSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa27(change: Ma27Change): FinancialLeverageSampleInputs {
  return { ...ma27Inputs, ...change };
}

/**
 * The figures as the recompute script prints them, each row space-separated: `figures` is EBIT,
 * DOL, EBIT* and EPS*; each plan is its interest, shares, EPS, financial leverage and total
 * leverage, a leverage "-" where it is not applicable.
 */
export interface Ma27Rows {
  readonly figures: string;
  readonly equityPlan: string;
  readonly debtPlan: string;
}
type Claims = readonly [
  FinancialLeverageSampleClaims["choice"],
  FinancialLeverageSampleClaims["leverageDefined"],
  FinancialLeverageSampleClaims["shownTie"]?,
];

const NOT_APPLICABLE = "-";
const leverage = (value: string | undefined) =>
  value === undefined || value === NOT_APPLICABLE ? null : value;

function plan(row: string): FinancialLeverageSamplePlan {
  const [interest = "", shares = "", eps = "", financial, total] = row.split(" ");
  return {
    interest,
    shares,
    eps,
    financialLeverage: leverage(financial),
    totalLeverage: leverage(total),
  };
}

/** A result from its rows and its claims; `shownTie` is `none` unless given. */
export function ma27Expectation(
  rows: Ma27Rows,
  [choice, leverageDefined, shownTie = "none"]: Claims,
): FinancialLeverageExpectation {
  const [ebit = "", operatingLeverage = "", indifferenceEbit = "", indifferenceEps = ""] =
    rows.figures.split(" ");
  return {
    status: "calculated",
    ebit,
    operatingLeverage,
    indifferenceEbit,
    indifferenceEps,
    equityPlan: plan(rows.equityPlan),
    debtPlan: plan(rows.debtPlan),
    claims: { choice, leverageDefined, shownTie },
  };
}

/** One contrast: the change, its claims and its rows. */
export const ma27Contrast = (
  change: Ma27Change,
  claims: Claims,
  rows: Ma27Rows,
): FinancialLeverageContrast => ({
  inputs: withMa27(change),
  expected: ma27Expectation(rows, claims),
});

export const ma27FinancialLeverage: FinancialLeverageScenario = {
  id: "MA-27",
  title: "财务杠杆与每股收益无差别点 / Financial leverage and EPS indifference",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-caiwu-chengben", chapters: ["资本结构"] }],
  inputs: ma27Inputs,
  expected: ma27Expectation(
    {
      figures: "1600000.00 1.88 1500000.00 0.7500",
      equityPlan: "200000.00 1200000 0.8125 1.23 2.31",
      debtPlan: "400000.00 1000000 0.8250 1.45 2.73",
    },
    ["debt", "both"],
  ),
};

/** Cases n1–n3: the inputs and every field issue they raise, in Tab order. */
export const ma27FieldErrors: readonly FinancialLeverageIssueCase[] = [
  {
    inputs: withMa27({ contributionMargin: "", taxRate: "abc", existingShares: "0" }),
    issues: ["contributionMargin required", "taxRate invalid", "existingShares out_of_range"],
  },
  {
    inputs: withMa27({
      contributionMargin: "-0",
      fixedOperatingCost: "-0",
      preferredDividend: "-0",
      taxRate: "100.00",
      newInterest: "0",
    }),
    issues: ["contributionMargin out_of_range", "taxRate out_of_range", "newInterest out_of_range"],
  },
  {
    inputs: withMa27({
      contributionMargin: "000000000003000000.00",
      taxRate: "25.001",
      existingShares: "-1",
      newShares: "1.5",
    }),
    issues: [
      "contributionMargin invalid",
      "taxRate invalid",
      "existingShares invalid",
      "newShares invalid",
    ],
  },
  // n3, continued: one share more than the range allows.
  {
    inputs: withMa27({ existingShares: "10000000000" }),
    issues: ["existingShares out_of_range"],
  },
];

/** Cases ri and ri+: EBIT is not positive at M = F and one cent beyond. */
export const ma27RuleBreaks: readonly FinancialLeverageIssueCase[] = [
  { inputs: withMa27({ fixedOperatingCost: "3000000.00" }), issues: ["ebit_not_positive"] },
  { inputs: withMa27({ fixedOperatingCost: "3000000.01" }), issues: ["ebit_not_positive"] },
];
