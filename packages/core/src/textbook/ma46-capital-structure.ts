// MA-46 (FAMA-99, D1365): the capital structure decision. The problem:
// 甲公司息税前利润每年 5,000,000 元，预计永续不变，税后利润全部分配，所得税税率 25%。
// 无风险报酬率 6%，市场平均报酬率 10%。公司考虑三个资本结构方案：方案一不举债，β 为 1.20；
// 方案二举债 10,000,000 元，税前债务资本成本 8%，β 升为 1.30；方案三举债 20,000,000 元，
// 税前债务资本成本 10%，β 升为 1.80。债务按市场价值计，市场价值等于账面价值。
// Plan 2 has the highest enterprise value (38,125,000.00) and the lowest weighted average cost of
// capital (9.84%); it is worth 3,402,777.78 more than plan 1, which borrows nothing. The PO's own
// data in the style of textbook examples; every expected value is a constant checked by the
// exact-fraction script design/tasks/FAMA-99-evidence/recompute-fama99.py, never computed by the
// system under test.
import type {
  CapitalStructureContrast,
  CapitalStructureExpectation,
  CapitalStructureIssueCase,
  CapitalStructureSampleClaims,
  CapitalStructureSampleInputs,
  CapitalStructureSamplePlan,
  CapitalStructureScenario,
} from "./capital-structure-types.ts";

export const ma46Inputs = {
  ebit: "5000000",
  taxRate: "25",
  riskFree: "6",
  marketReturn: "10",
  debt1: "0",
  debtRate1: "0",
  beta1: "1.2",
  debt2: "10000000",
  debtRate2: "8",
  beta2: "1.3",
  debt3: "20000000",
  debtRate3: "10",
  beta3: "1.8",
} as const satisfies CapitalStructureSampleInputs;

export type Ma46Change = Partial<CapitalStructureSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa46(change: Ma46Change): CapitalStructureSampleInputs {
  return { ...ma46Inputs, ...change };
}

/**
 * One plan's calculated rows as its table lists them: cost of equity, equity value, enterprise
 * value and weighted average cost of capital (percentages without "%").
 */
export type Ma46Plan = readonly [string, string, string, string];

/** A plan's shown values from its rows. */
export function ma46Plan([
  costOfEquity,
  equityValue,
  enterpriseValue,
  weightedAverageCost,
]: Ma46Plan): CapitalStructureSamplePlan {
  return { costOfEquity, equityValue, enterpriseValue, weightedAverageCost };
}

export const ma46Claims = (
  best: CapitalStructureSampleClaims["best"],
  leverage: CapitalStructureSampleClaims["leverage"],
): CapitalStructureSampleClaims => ({ best, leverage });

/** The sample's after-tax EBIT, which every contrast that keeps EBIT and the tax rate shares. */
export const ma46AfterTaxEbit = "3750000.00";

/** A result from the three plans' rows, the leverage gain, the claims and the after-tax EBIT. */
export const ma46Expectation = (
  [plan1, plan2, plan3]: readonly [Ma46Plan, Ma46Plan, Ma46Plan],
  leverageGain: string,
  claims: CapitalStructureSampleClaims,
  afterTaxEbit: string = ma46AfterTaxEbit,
): CapitalStructureExpectation => ({
  plan1: ma46Plan(plan1),
  plan2: ma46Plan(plan2),
  plan3: ma46Plan(plan3),
  afterTaxEbit,
  leverageGain,
  claims,
});

/** One contrast: the change, then the expectation's arguments. */
export const ma46Contrast = (
  change: Ma46Change,
  ...expected: Parameters<typeof ma46Expectation>
): CapitalStructureContrast => ({
  inputs: withMa46(change),
  expected: ma46Expectation(...expected),
});

/** The sample's three plans, which the contrasts reuse when they keep a plan's inputs. */
export const ma46SamplePlans = {
  plan1: ["10.80", "34722222.22", "34722222.22", "10.80"],
  plan2: ["11.20", "28125000.00", "38125000.00", "9.84"],
  plan3: ["13.20", "17045454.55", "37045454.55", "10.12"],
} as const satisfies Record<string, Ma46Plan>;

export const ma46CapitalStructure: CapitalStructureScenario = {
  id: "MA-46",
  title: "资本结构决策 / Capital structure decision",
  source: "自编，仿教材例题风格",
  // MA-27's chapter, so the sample joins its group after MA-27 (D1365).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["资本结构"] }],
  inputs: ma46Inputs,
  expected: ma46Expectation(
    [ma46SamplePlans.plan1, ma46SamplePlans.plan2, ma46SamplePlans.plan3],
    "3402777.78",
    ma46Claims("plan2", "adds"),
  ),
};

/** Cases n1–n12: the inputs and every field issue they raise, in Tab order. */
export const ma46FieldErrors: readonly CapitalStructureIssueCase[] = [
  { inputs: withMa46({ ebit: "" }), issues: ["ebit required"] },
  { inputs: withMa46({ beta2: "   " }), issues: ["beta2 required"] },
  { inputs: withMa46({ taxRate: "25%" }), issues: ["taxRate invalid"] },
  { inputs: withMa46({ debt3: "-100" }), issues: ["debt3 invalid"] },
  { inputs: withMa46({ beta1: "1.205" }), issues: ["beta1 invalid"] },
  { inputs: withMa46({ debt2: "1".repeat(21) }), issues: ["debt2 invalid"] },
  { inputs: withMa46({ ebit: "0" }), issues: ["ebit out_of_range"] },
  { inputs: withMa46({ beta3: "0" }), issues: ["beta3 out_of_range"] },
  { inputs: withMa46({ riskFree: "20.01" }), issues: ["riskFree out_of_range"] },
  { inputs: withMa46({ debtRate1: "30.01" }), issues: ["debtRate1 out_of_range"] },
  { inputs: withMa46({ taxRate: "50.01" }), issues: ["taxRate out_of_range"] },
  { inputs: withMa46({ marketReturn: "40.01" }), issues: ["marketReturn out_of_range"] },
];

/** Cases x1–x5: the whole-set rules, judged in order (x5 breaks both and reports the first). */
export const ma46RuleBreaks: readonly CapitalStructureIssueCase[] = [
  { inputs: withMa46({ marketReturn: "6" }), issues: ["market_not_above_risk_free"] },
  { inputs: withMa46({ marketReturn: "5" }), issues: ["market_not_above_risk_free"] },
  { inputs: withMa46({ debtRate3: "25" }), issues: ["interest_not_below_ebit"] },
  { inputs: withMa46({ debt2: "70000000" }), issues: ["interest_not_below_ebit"] },
  {
    inputs: withMa46({ marketReturn: "6", debtRate3: "25" }),
    issues: ["market_not_above_risk_free"],
  },
];
