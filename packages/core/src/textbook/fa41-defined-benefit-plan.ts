// FA-41 (FAMA-84, D1326): one period of a defined benefit plan. The obligation opens at 1,000 and
// the plan assets at 800, at a 5% discount rate; service cost is 120, contributions 100 and
// benefits paid 60; the actuary closes the obligation at 1,150 and the assets are valued at 870.
// Interest cost 50 less interest income 40 is net interest 10, so profit or loss bears 130; the
// obligation ends 40 above the expected 1,110 (an actuarial loss) and the assets 10 below the
// expected 880, a remeasurement loss of 50 in other comprehensive income; the net liability goes
// from 200 to 280. The PO's own data in the style of textbook examples; every expected value is a
// hand-calculated constant checked by an integer-cent script (design/tasks/FAMA-84-evidence),
// never computed by the system under test.
import type {
  DefinedBenefitPlanContrast,
  DefinedBenefitPlanExpectation,
  DefinedBenefitPlanIssueCase,
  DefinedBenefitPlanSampleInputs,
  DefinedBenefitPlanSampleRemeasurement,
  DefinedBenefitPlanScenario,
} from "./defined-benefit-plan-types.ts";

export const fa41Inputs = {
  openingObligation: "1000.00",
  openingAssets: "800.00",
  discountRate: "5.00",
  currentServiceCost: "120.00",
  contributions: "100.00",
  benefitsPaid: "60.00",
  closingObligation: "1150.00",
  closingAssets: "870.00",
} as const satisfies DefinedBenefitPlanSampleInputs;

export type Fa41Change = Partial<DefinedBenefitPlanSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa41(change: Fa41Change): DefinedBenefitPlanSampleInputs {
  return { ...fa41Inputs, ...change };
}

/** IC, II, NI and PL: the interest and what profit or loss bears. */
export type Fa41ProfitOrLoss = readonly [string, string, string, string];
/** EO, AGL, EA, RA and OCI: the remeasurement and its two parts. */
export type Fa41Remeasurement = readonly [string, string, string, string, string];
/** NL0 and NL1: the opening and closing net liability. */
export type Fa41NetLiability = readonly [string, string];

/** The sample's profit or loss: shared by every contrast that keeps its opening balances. */
export const fa41SampleProfitOrLoss: Fa41ProfitOrLoss = ["50.00", "40.00", "10.00", "130.00"];

/** A result from its three groups of amounts, in the result's order, and its claim. */
export function fa41Expectation(
  [interestCost, interestIncome, netInterest, profitOrLoss]: Fa41ProfitOrLoss,
  [
    expectedObligation,
    actuarialLoss,
    expectedAssets,
    returnExcludingInterest,
    otherComprehensiveIncome,
  ]: Fa41Remeasurement,
  [openingNetLiability, closingNetLiability]: Fa41NetLiability,
  remeasurement: DefinedBenefitPlanSampleRemeasurement,
): DefinedBenefitPlanExpectation {
  return {
    status: "calculated",
    interestCost,
    interestIncome,
    netInterest,
    profitOrLoss,
    expectedObligation,
    actuarialLoss,
    expectedAssets,
    returnExcludingInterest,
    otherComprehensiveIncome,
    openingNetLiability,
    closingNetLiability,
    claims: { remeasurement },
  };
}

/** One contrast: the change and its expected result. */
export const fa41Contrast = (
  change: Fa41Change,
  expected: DefinedBenefitPlanExpectation,
): DefinedBenefitPlanContrast => ({ inputs: withFa41(change), expected });

export const fa41DefinedBenefitPlan: DefinedBenefitPlanScenario = {
  id: "FA-41",
  title: "设定受益计划 / Defined benefit plan",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["职工薪酬"] }],
  inputs: fa41Inputs,
  expected: fa41Expectation(
    fa41SampleProfitOrLoss,
    ["1110.00", "40.00", "880.00", "-10.00", "-50.00"],
    ["200.00", "280.00"],
    "loss",
  ),
};

/** 21 characters: one past the length rule. */
const twentyOne = "870.00".padStart(21, "0");

/** Cases n1–n4 and the other field errors: the inputs and every issue they raise, in Tab order. */
export const fa41FieldErrors: readonly DefinedBenefitPlanIssueCase[] = [
  // n1–n4, the task book's own.
  { inputs: withFa41({ discountRate: "100.01" }), issues: ["discountRate out_of_range"] },
  { inputs: withFa41({ closingObligation: "0" }), issues: ["closingObligation out_of_range"] },
  { inputs: withFa41({ closingAssets: "870元" }), issues: ["closingAssets invalid"] },
  { inputs: withFa41({ currentServiceCost: "" }), issues: ["currentServiceCost required"] },
  { inputs: withFa41({ openingObligation: "-0" }), issues: ["openingObligation invalid"] },
  { inputs: withFa41({ openingAssets: "1e3" }), issues: ["openingAssets invalid"] },
  { inputs: withFa41({ contributions: "100.005" }), issues: ["contributions invalid"] },
  { inputs: withFa41({ benefitsPaid: "1000000000" }), issues: ["benefitsPaid out_of_range"] },
  { inputs: withFa41({ closingAssets: twentyOne }), issues: ["closingAssets invalid"] },
  // With a field issue the whole-set rules are not judged (A1 1,200 alone is plan_surplus).
  {
    inputs: withFa41({ closingAssets: "1200", currentServiceCost: "" }),
    issues: ["currentServiceCost required"],
  },
  {
    inputs: withFa41({ discountRate: "", benefitsPaid: "60元", closingObligation: "0" }),
    issues: ["discountRate required", "benefitsPaid invalid", "closingObligation out_of_range"],
  },
];

/** Cases d, e, e2 and g: the plan's assets above its obligation, or benefits above a balance. */
export const fa41RuleBreaks: readonly DefinedBenefitPlanIssueCase[] = [
  { inputs: withFa41({ closingAssets: "1200" }), issues: ["plan_surplus"] },
  { inputs: withFa41({ benefitsPaid: "941" }), issues: ["benefits_exceed_balance"] },
  {
    inputs: withFa41({ openingAssets: "1000", contributions: "500", benefitsPaid: "1171" }),
    issues: ["benefits_exceed_balance"],
  },
  { inputs: withFa41({ openingAssets: "1000.01" }), issues: ["plan_surplus"] },
  // Both rules broken: only the first, benefits above a balance, is reported.
  {
    inputs: withFa41({ benefitsPaid: "941", closingAssets: "1200" }),
    issues: ["benefits_exceed_balance"],
  },
];
