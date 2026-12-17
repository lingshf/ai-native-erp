// FA-36 (FAMA-69, D1271): a change in accounting policy (CAS 28). From 1 January this year an
// investment property moves from the cost model to the fair value model, and the cumulative
// effect is practicably determinable, so the change is applied retrospectively. The profit
// before tax differences (new − old) are 700,000.00 for the earlier years, 500,000.00 for last
// year and 200,000.00 for this year; at a 25% tax rate the cumulative effect is 900,000.00, and
// with a 10% reserve the opening surplus reserve rises by 90,000.00 and the opening undistributed
// profit by 810,000.00. The PO's own data in the style of textbook examples; every expected value
// is a hand-calculated constant checked by an integer-cent script
// (design/tasks/FAMA-69-evidence), never computed by the system under test.
import type {
  AccountingPolicyChangeContrast,
  AccountingPolicyChangeExpectation,
  AccountingPolicyChangeIssueCase,
  AccountingPolicyChangeSampleClaims,
  AccountingPolicyChangeSampleInputs,
  AccountingPolicyChangeScenario,
} from "./accounting-policy-change-types.ts";

export const fa36Inputs = {
  practicable: "yes",
  earlierDifference: "700000.00",
  priorDifference: "500000.00",
  currentDifference: "200000.00",
  taxRate: "25.00",
  reserveRate: "10.00",
} as const satisfies AccountingPolicyChangeSampleInputs;

export type Fa36Change = Partial<AccountingPolicyChangeSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa36(change: Fa36Change): AccountingPolicyChangeSampleInputs {
  return { ...fa36Inputs, ...change };
}

type Computed = string | null;
/** T0, N0, T1, N1, C (null: not computed), then R, U, T2 and N2, in the result's order. */
export type Fa36Figures = readonly [
  Computed,
  Computed,
  Computed,
  Computed,
  Computed,
  string,
  string,
  string,
  string,
];
type Claims = readonly [
  AccountingPolicyChangeSampleClaims["method"],
  AccountingPolicyChangeSampleClaims["cumulative"],
  AccountingPolicyChangeSampleClaims["current"],
];

/** A result from its nine figures and its three claims. */
export function fa36Expectation(
  [t0, n0, t1, n1, c, r, u, t2, n2]: Fa36Figures,
  [method, cumulative, current]: Claims,
): AccountingPolicyChangeExpectation {
  return {
    status: "calculated",
    earlierTaxEffect: t0,
    priorOpeningAdjustment: n0,
    priorTaxEffect: t1,
    priorNetProfitAdjustment: n1,
    cumulativeEffect: c,
    surplusReserveAdjustment: r,
    retainedEarningsAdjustment: u,
    currentTaxEffect: t2,
    currentNetProfitEffect: n2,
    claims: { method, cumulative, current },
  };
}

/** One contrast: the change, its figures and its claims. */
export const fa36Contrast = (
  change: Fa36Change,
  figures: Fa36Figures,
  claims: Claims,
): AccountingPolicyChangeContrast => ({
  inputs: withFa36(change),
  expected: fa36Expectation(figures, claims),
});

export const fa36AccountingPolicyChange: AccountingPolicyChangeScenario = {
  id: "FA-36",
  title: "会计政策变更 / Change in accounting policy",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["会计政策、会计估计变更和差错更正"] }],
  inputs: fa36Inputs,
  expected: fa36Expectation(
    [
      "175000.00",
      "525000.00",
      "125000.00",
      "375000.00",
      "900000.00",
      "90000.00",
      "810000.00",
      "50000.00",
      "150000.00",
    ],
    ["retrospective_application", "increase", "increase"],
  ),
};

/** Cases n1–n3: the inputs and every field issue they raise, in Tab order. */
export const fa36FieldErrors: readonly AccountingPolicyChangeIssueCase[] = [
  { inputs: withFa36({ earlierDifference: "" }), issues: ["earlierDifference required"] },
  { inputs: withFa36({ practicable: "" }), issues: ["practicable required"] },
  {
    inputs: withFa36({ earlierDifference: "1000000000" }),
    issues: ["earlierDifference out_of_range"],
  },
  {
    inputs: withFa36({ earlierDifference: "-1000000000" }),
    issues: ["earlierDifference out_of_range"],
  },
  { inputs: withFa36({ taxRate: "100.01" }), issues: ["taxRate out_of_range"] },
  { inputs: withFa36({ earlierDifference: "700000.001" }), issues: ["earlierDifference invalid"] },
];
