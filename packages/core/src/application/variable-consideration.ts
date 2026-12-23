// FAMA-90 (D1340): the server side of FA-44 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `variableConsiderationClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/variable-consideration.ts) and the demo answer (infra
// demo-ai-variable-consideration.ts) only read it, with the words of -claim-text.ts.
import {
  calculateVariableConsideration,
  type VariableConsiderationClaimFigures,
  type VariableConsiderationClaims,
  type VariableConsiderationFigures,
  type VariableConsiderationInput,
  type VariableConsiderationWeighted,
  variableConsiderationClaimFigures,
  variableConsiderationFieldText,
} from "@erp/core/contracts/variable-consideration";

export {
  calculateVariableConsideration,
  type VariableConsiderationClaimFigures,
  type VariableConsiderationClaims,
  type VariableConsiderationFigures,
  type VariableConsiderationInput,
  type VariableConsiderationInvalid,
  type VariableConsiderationMethod,
  type VariableConsiderationResult,
  variableConsiderationClaimFigures,
  variableConsiderationClaimText,
  variableConsiderationClaimValues,
  variableConsiderationFieldIssues,
  variableConsiderationFieldText,
  variableConsiderationMethodName,
  variableConsiderationTeaching,
  variableConsiderationText,
} from "@erp/core/contracts/variable-consideration";
export { variableConsiderationInputSchema } from "@erp/core/contracts/variable-consideration-schema";

/** The whitelist (D1340): exactly these eight keys; the method gap G is not among them. */
export interface VariableConsiderationContextResult {
  readonly expectedValue: string;
  readonly mostLikely: string;
  readonly estimate: string;
  readonly included: string;
  readonly constrained: string;
  readonly transactionPrice: string;
  readonly weighted: VariableConsiderationWeighted;
  readonly claims: VariableConsiderationClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function variableConsiderationContextResult(
  figures: VariableConsiderationFigures,
): VariableConsiderationContextResult {
  const { outcome1, outcome2, outcome3 } = figures.weighted;
  const { constraint, methodGap } = figures.claims;
  return {
    expectedValue: figures.expectedValue,
    mostLikely: figures.mostLikely,
    estimate: figures.estimate,
    included: figures.included,
    constrained: figures.constrained,
    transactionPrice: figures.transactionPrice,
    weighted: { outcome1, outcome2, outcome3 },
    claims: { constraint, methodGap },
  };
}

/**
 * The figures the claim sentences quote for a calculated input: the typed limit and the shown
 * result, with G = |E − M| recomputed from the input (it is rounded from the exact difference, so
 * the whitelist's rounded E and M cannot give it), each passed through `format`.
 */
export function variableConsiderationClaimFiguresOf(
  input: VariableConsiderationInput,
  format?: (value: string) => string,
): VariableConsiderationClaimFigures {
  const figures = calculateVariableConsideration(input);
  if (figures.status !== "calculated") throw new TypeError("a calculated input expected");
  const constraintAmount = variableConsiderationFieldText(input.constraintAmount);
  return variableConsiderationClaimFigures({ ...figures, constraintAmount }, format);
}
