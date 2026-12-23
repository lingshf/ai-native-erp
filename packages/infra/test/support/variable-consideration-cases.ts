import type { VariableConsiderationInput } from "@erp/core/application";
import {
  probabilities,
  withFa44,
} from "../../../core/test/support/variable-consideration-sample.ts";

// FAMA-90 (D1340): FA-44's fixed cases as the infra tests type them, from the task book's 对照用例
// and 字段错误用例 tables (numbers from recompute-fama90.out.txt). The sample itself is the core
// tests' `fa44Sample`; each case here changes only the fields the table names.
export {
  fa44Sample,
  withFa44,
} from "../../../core/test/support/variable-consideration-sample.ts";

type Constraint = "binding" | "notBinding";
type MethodGap = "expectedHigher" | "mostLikelyHigher" | "equal";
export interface VariableConsiderationCase {
  readonly input: VariableConsiderationInput;
  readonly claims: readonly [Constraint, MethodGap];
}
const legal = (
  change: Partial<VariableConsiderationInput>,
  constraint: Constraint,
  methodGap: MethodGap,
): VariableConsiderationCase => ({ input: withFa44(change), claims: [constraint, methodGap] });

const ML = { method: "mostLikely" } as const;
const REVERSED = probabilities("50.00", "30.00", "20.00");
const ALL_ON_THIRD = probabilities("0.00", "0.00", "100.00");
const TIED = probabilities("20.00", "40.00", "40.00");
const WIDEST = "999999999.99";

/** The sample's claims, then a–k, z′, r, l, o, x1′, x2″ and w: all six claim combinations. */
export const fa44SampleClaims = ["binding", "mostLikelyHigher"] as const;
export const fa44Cases = {
  a: legal({ constraintAmount: "150000.00" }, "notBinding", "mostLikelyHigher"),
  b: legal({ ...ML, constraintAmount: "300000.00" }, "notBinding", "mostLikelyHigher"),
  c: legal(ML, "binding", "mostLikelyHigher"),
  d: legal(REVERSED, "notBinding", "expectedHigher"),
  e: legal({ ...REVERSED, constraintAmount: "50000.00" }, "binding", "expectedHigher"),
  f: legal(ALL_ON_THIRD, "binding", "equal"),
  g: legal({ ...ALL_ON_THIRD, constraintAmount: "200000.00" }, "notBinding", "equal"),
  h: legal({ constraintAmount: "130000.00" }, "notBinding", "mostLikelyHigher"),
  k: legal({ constraintAmount: "0.00" }, "binding", "mostLikelyHigher"),
  "z′": legal(
    { amount2: "100000.01", constraintAmount: "130000.00" },
    "binding",
    "mostLikelyHigher",
  ),
  r: legal(
    {
      ...{ amount1: "0.01", amount2: "0.01", amount3: "0.00" },
      ...probabilities("50.00", "50.00", "0.00"),
      constraintAmount: "1000.00",
    },
    "notBinding",
    "equal",
  ),
  l: legal(
    { amount2: "200000.00", ...TIED, ...ML, constraintAmount: "300000.00" },
    "notBinding",
    "mostLikelyHigher",
  ),
  o: legal(
    { fixedConsideration: "0.00", amount2: "0.00", amount3: "0.00", constraintAmount: "0.00" },
    "notBinding",
    "equal",
  ),
  "x1′": legal(probabilities("19.99", "30.00", "50.01"), "binding", "mostLikelyHigher"),
  "x2″": legal({ ...probabilities("100.00", "0.00", "0.00"), ...ML }, "notBinding", "equal"),
  w: legal(
    {
      ...{ fixedConsideration: WIDEST, amount1: WIDEST, constraintAmount: WIDEST },
      ...probabilities("100.00", "0.00", "0.00"),
    },
    "notBinding",
    "equal",
  ),
} as const satisfies Record<string, VariableConsiderationCase>;

/** The whole-set rules: each answered 200 with `invalid`, never asked of the model. */
export const fa44RuleBreaks = {
  x1: { input: withFa44({ probability3: "49.99" }), code: "probability_sum" },
  x2: { input: withFa44({ ...TIED, ...ML }), code: "most_likely_tie" },
  "x2′": { input: withFa44(TIED), code: "most_likely_tie" },
  "x1+x2": { input: withFa44(probabilities("30.00", "40.00", "40.00")), code: "probability_sum" },
} as const;

/** n1–n10: each a field issue the schema refuses (400, no model call). */
export const fa44FieldErrors = {
  n1: {
    input: withFa44({ fixedConsideration: "" }),
    field: "fixedConsideration",
    code: "required",
  },
  n2: { input: withFa44({ amount1: "   " }), field: "amount1", code: "required" },
  n3: { input: withFa44({ amount2: "-1" }), field: "amount2", code: "invalid" },
  n4: { input: withFa44({ probability1: "12.345" }), field: "probability1", code: "invalid" },
  n5: { input: withFa44({ constraintAmount: "1e3" }), field: "constraintAmount", code: "invalid" },
  n6: { input: withFa44({ amount3: "1".repeat(21) }), field: "amount3", code: "invalid" },
  n7: { input: withFa44({ probability2: "100.01" }), field: "probability2", code: "out_of_range" },
  n8: {
    input: withFa44({ fixedConsideration: "1000000000" }),
    field: "fixedConsideration",
    code: "out_of_range",
  },
  n9: { input: withFa44({ method: "median" }), field: "method", code: "invalid" },
  n10: { input: withFa44({ method: "" }), field: "method", code: "required" },
} as const;

/** Spellings of the sample the page accepts: each answered with the sample's own figures. */
export const fa44FieldAccepted = {
  "padded amounts": withFa44({ fixedConsideration: " 1000000.00 ", amount2: "0100000" }),
  "padded method": withFa44({ method: " expectedValue " }),
  "20 characters": withFa44({ constraintAmount: "00000000000100000.00" }),
};
