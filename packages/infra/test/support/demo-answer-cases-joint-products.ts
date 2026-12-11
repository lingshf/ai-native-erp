import {
  type AiInterpretContext,
  calculateJointProducts,
  type JointProductsInput,
} from "@erp/core/application";
import { ma18Contrasts, ma18JointProducts, ma18Product as product } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-44 (D1130, D990): the `jointProducts` scope's cases for the demo answer length guard: the
// sample, every contrast (case 7, `large`, has the widest amounts) and `threeDecisions`, where
// all three decision sentences appear at once.

/** Three products, each with a plan: J1 +18,000.00 process, J2 −4,000.00 sell, J3 0.00 either. */
export const threeDecisions: JointProductsInput = {
  jointCost: "120000.00",
  products: [
    product("6000", "20.00", "30000.00", "28.00"),
    product("4000", "15.00", "20000.00", "19.00"),
    product("1000", "10.00", "5000.00", "15.00"),
  ],
};

const samples: readonly (readonly [string, JointProductsInput])[] = [
  ["MA-18", ma18JointProducts.inputs],
  ...Object.entries(ma18Contrasts).map(
    ([name, { inputs }]): readonly [string, JointProductsInput] => [`MA-18 ${name}`, inputs],
  ),
  ["MA-18 threeDecisions", threeDecisions],
];

/** The context's result, recomputed as the scope does: no `status` and no per-unit costs. */
export function jointProductsResult(input: JointProductsInput) {
  const calculated = calculateJointProducts(input);
  if (calculated.status === "fieldIssues") throw new Error("MA-18 inputs are well-formed");
  const { status: _ok, unitCosts: _shown, ...result } = calculated;
  return result;
}

export const jointProductsAnswerCases: readonly AnswerCase[] = samples.map(([name, input]) => ({
  name,
  context: {
    scope: "jointProducts",
    teaching: true,
    language: "zh",
    input,
    result: jointProductsResult(input),
  } satisfies AiInterpretContext,
}));
