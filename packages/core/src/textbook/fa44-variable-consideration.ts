// FA-44 (FAMA-90, D1340): a company signs an equipment installation contract with a customer for
// a fixed consideration of 1,000,000 and a bonus for early completion. It estimates no bonus (0)
// at 20%, a bonus of 100,000 at 30% and of 200,000 at 50%. With many similar contracts it uses
// the expected value, 130,000; it judges that 100,000 is highly probable not to reverse
// significantly, so only 100,000 enters the transaction price of 1,100,000 and 30,000 stays
// out. The PO's own data in the style of textbook examples; every expected value is a constant
// checked by an exact script (design/tasks/FAMA-90-evidence), never computed by the system under
// test.
import type {
  VariableConsiderationContrast,
  VariableConsiderationExpectation,
  VariableConsiderationIssueCase,
  VariableConsiderationSampleClaims,
  VariableConsiderationSampleInputs,
  VariableConsiderationScenario,
} from "./variable-consideration-types.ts";

export const fa44Inputs = {
  fixedConsideration: "1000000.00",
  amount1: "0.00",
  probability1: "20.00",
  amount2: "100000.00",
  probability2: "30.00",
  amount3: "200000.00",
  probability3: "50.00",
  method: "expectedValue",
  constraintAmount: "100000.00",
} as const satisfies VariableConsiderationSampleInputs;

export type Fa44Change = Partial<VariableConsiderationSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa44(change: Fa44Change): VariableConsiderationSampleInputs {
  return { ...fa44Inputs, ...change };
}

/** The results table's three weighted rows, outcome 1 first. */
export type Fa44Weighted = readonly [string, string, string];
/** E, M and X: the two estimates and the chosen one. */
export type Fa44Estimates = readonly [string, string, string];
/** Included, constrained and the transaction price. */
export type Fa44Price = readonly [string, string, string];
/** The two claims, the constraint then the method gap, and G = |E − M|. */
export type Fa44Claims = readonly [
  VariableConsiderationSampleClaims["constraint"],
  VariableConsiderationSampleClaims["methodGap"],
  string,
];

/** A result from its method, its three groups of figures, in order, and its claims. */
export function fa44Expectation(
  method: VariableConsiderationSampleInputs["method"],
  [outcome1, outcome2, outcome3]: Fa44Weighted,
  [expectedValue, mostLikely, estimate]: Fa44Estimates,
  [included, constrained, transactionPrice]: Fa44Price,
  [constraint, methodGap, gap]: Fa44Claims,
): VariableConsiderationExpectation {
  return {
    status: "calculated",
    method,
    weighted: { outcome1, outcome2, outcome3 },
    expectedValue,
    mostLikely,
    estimate,
    included,
    constrained,
    transactionPrice,
    gap,
    claims: { constraint, methodGap },
  };
}

/** One contrast: the change and its expected result, whose method is the inputs'. */
export function fa44Contrast(
  change: Fa44Change,
  ...figures: [Fa44Weighted, Fa44Estimates, Fa44Price, Fa44Claims]
): VariableConsiderationContrast {
  const inputs = withFa44(change);
  return { inputs, expected: fa44Expectation(inputs.method, ...figures) };
}

export const fa44VariableConsideration: VariableConsiderationScenario = {
  id: "FA-44",
  title: "可变对价 / Variable consideration",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["收入"] }],
  ...fa44Contrast(
    {},
    ["0.00", "30000.00", "100000.00"],
    ["130000.00", "200000.00", "130000.00"],
    ["100000.00", "30000.00", "1100000.00"],
    ["binding", "mostLikelyHigher", "70000.00"],
  ),
};

/** Cases n1–n8 (the page's) and n9–n10 (the wire's): every issue they raise, in Tab order. */
export const fa44FieldErrors: readonly VariableConsiderationIssueCase[] = [
  { inputs: withFa44({ fixedConsideration: "" }), issues: ["fixedConsideration required"] },
  { inputs: withFa44({ amount1: "   " }), issues: ["amount1 required"] },
  { inputs: withFa44({ amount2: "-1" }), issues: ["amount2 invalid"] },
  { inputs: withFa44({ probability1: "12.345" }), issues: ["probability1 invalid"] },
  { inputs: withFa44({ constraintAmount: "1e3" }), issues: ["constraintAmount invalid"] },
  { inputs: withFa44({ amount3: "1".repeat(21) }), issues: ["amount3 invalid"] },
  { inputs: withFa44({ probability2: "100.01" }), issues: ["probability2 out_of_range"] },
  {
    inputs: withFa44({ fixedConsideration: "1000000000" }),
    issues: ["fixedConsideration out_of_range"],
  },
];

/** n9 and n10: the method on the wire only, as the page's select always holds one of the two. */
export const fa44MethodErrors = [
  { method: "median", issues: ["method invalid"] },
  { method: "", issues: ["method required"] },
] as const;

/** Cases x1, x2, x2′ and x1+x2: the whole-set rules, the first broken one reported alone. */
export const fa44RuleBreaks: readonly VariableConsiderationIssueCase[] = [
  { inputs: withFa44({ probability3: "49.99" }), issues: ["probability_sum"] },
  {
    inputs: withFa44({
      probability1: "20.00",
      probability2: "40.00",
      probability3: "40.00",
      method: "mostLikely",
    }),
    issues: ["most_likely_tie"],
  },
  {
    inputs: withFa44({ probability1: "20.00", probability2: "40.00", probability3: "40.00" }),
    issues: ["most_likely_tie"],
  },
  // A sum of 110% and a tie: only the first rule is reported.
  {
    inputs: withFa44({ probability1: "30.00", probability2: "40.00", probability3: "40.00" }),
    issues: ["probability_sum"],
  },
];
