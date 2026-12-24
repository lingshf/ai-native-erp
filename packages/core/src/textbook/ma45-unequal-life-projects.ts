// MA-45 (FAMA-97, D1362): mutually exclusive projects with unequal lives. The problem:
// 甲公司有两个互斥的设备投资项目，资本成本 10%。项目 A 原始投资 100,000 元，
// 寿命 3 年，每年年末现金净流量 45,000 元；项目 B 原始投资 160,000 元，寿命 6 年，
// 每年年末现金净流量 40,000 元。两个项目都没有残值，到期后都可以按原样重新投资。
// B's net present value is higher (14,210.43 against 11,908.34), but A's equivalent annuity is
// (4,788.52 against 3,262.82), and over the common 6 years A is worth 20,855.25: choose A. The
// PO's own data in the style of textbook examples; every expected value is a constant checked by
// the exact-fraction script design/tasks/FAMA-97-evidence/recompute-fama97.py, never computed by
// the system under test.
import type {
  UnequalLifeProjectsContrast,
  UnequalLifeProjectsExpectation,
  UnequalLifeProjectsIssueCase,
  UnequalLifeProjectsSampleClaims,
  UnequalLifeProjectsSampleInputs,
  UnequalLifeProjectsSampleProject,
  UnequalLifeProjectsScenario,
} from "./unequal-life-projects-types.ts";

export const ma45Inputs = {
  investmentA: "100000",
  annualCashFlowA: "45000",
  lifeA: "3",
  investmentB: "160000",
  annualCashFlowB: "40000",
  lifeB: "6",
  discountRate: "10",
} as const satisfies UnequalLifeProjectsSampleInputs;

export type Ma45Change = Partial<UnequalLifeProjectsSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa45(change: Ma45Change): UnequalLifeProjectsSampleInputs {
  return { ...ma45Inputs, ...change };
}

/**
 * One project's column as the table lists it: annuity factor, net present value, equivalent
 * annuity, times invested over the common period and the net present value over it.
 */
export type Ma45Project = readonly [string, string, string, string, string];

/** A project's shown values from its rows. */
export function ma45Project([
  annuityFactor,
  netPresentValue,
  equivalentAnnuity,
  timesInvested,
  commonPeriodValue,
]: Ma45Project): UnequalLifeProjectsSampleProject {
  return { annuityFactor, netPresentValue, equivalentAnnuity, timesInvested, commonPeriodValue };
}

export const ma45Claims = (
  choice: UnequalLifeProjectsSampleClaims["choice"],
  naive: UnequalLifeProjectsSampleClaims["naive"],
): UnequalLifeProjectsSampleClaims => ({ choice, naive });

/** A result from the common period, both columns' rows and the claims. */
export const ma45Expectation = (
  commonLife: string,
  projectA: Ma45Project,
  projectB: Ma45Project,
  claims: UnequalLifeProjectsSampleClaims,
): UnequalLifeProjectsExpectation => ({
  projectA: ma45Project(projectA),
  projectB: ma45Project(projectB),
  commonLife,
  claims,
});

/** One contrast: the change, then the expectation's arguments. */
export const ma45Contrast = (
  change: Ma45Change,
  ...expected: Parameters<typeof ma45Expectation>
): UnequalLifeProjectsContrast => ({
  inputs: withMa45(change),
  expected: ma45Expectation(...expected),
});

/** The sample's project A column, which every contrast that keeps A's inputs shares. */
export const ma45SampleA: Ma45Project = ["2.4869", "11908.34", "4788.52", "2", "20855.25"];

export const ma45UnequalLifeProjects: UnequalLifeProjectsScenario = {
  id: "MA-45",
  title: "寿命期不同的互斥项目 / Mutually exclusive projects with unequal lives",
  source: "自编，仿教材例题风格",
  // MA-40's chapter, so the sample joins its group after MA-40 (D1362).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["投资项目资本预算"] }],
  inputs: ma45Inputs,
  expected: ma45Expectation(
    "6",
    ma45SampleA,
    ["4.3553", "14210.43", "3262.82", "1", "14210.43"],
    ma45Claims("projectA", "misleads"),
  ),
};

/** Cases n1–n11: the inputs and every field issue they raise, in Tab order. */
export const ma45FieldErrors: readonly UnequalLifeProjectsIssueCase[] = [
  { inputs: withMa45({ investmentA: "" }), issues: ["investmentA required"] },
  { inputs: withMa45({ annualCashFlowB: "   " }), issues: ["annualCashFlowB required"] },
  { inputs: withMa45({ lifeA: "3.5" }), issues: ["lifeA invalid"] },
  { inputs: withMa45({ investmentB: "-100" }), issues: ["investmentB invalid"] },
  { inputs: withMa45({ discountRate: "10%" }), issues: ["discountRate invalid"] },
  { inputs: withMa45({ annualCashFlowA: "1".repeat(21) }), issues: ["annualCashFlowA invalid"] },
  { inputs: withMa45({ investmentA: "0" }), issues: ["investmentA out_of_range"] },
  { inputs: withMa45({ lifeB: "21" }), issues: ["lifeB out_of_range"] },
  { inputs: withMa45({ discountRate: "0.99" }), issues: ["discountRate out_of_range"] },
  { inputs: withMa45({ discountRate: "50.01" }), issues: ["discountRate out_of_range"] },
  { inputs: withMa45({ annualCashFlowB: "1.234" }), issues: ["annualCashFlowB invalid"] },
];

/** Cases x1 and x1′: equal lives break the whole-set rule. */
export const ma45RuleBreaks: readonly UnequalLifeProjectsIssueCase[] = [
  { inputs: withMa45({ lifeB: "3" }), issues: ["same_life"] },
  { inputs: withMa45({ lifeA: "20", lifeB: "20" }), issues: ["same_life"] },
];
