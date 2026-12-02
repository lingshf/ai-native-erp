import {
  calculateCvp,
  cvpInputIssues,
  type CvpInputs,
  type CvpResult,
} from "../management-accounting/cvp.ts";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-03 `cvp` (AI epic §2.1 FAMA-03 row, D857): the only keys sent for this scope. The five
 * inputs as decimal strings (already summarised when they came from the month's actuals) and the
 * result the server recomputes from them; no company, invoice or account detail.
 */
export interface CvpContext {
  readonly scope: "cvp";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: CvpInputs;
  readonly result: CvpResult;
}

/** The scope's inputs are exactly the five well-formed decimal strings. */
export function acceptsCvp({ scope }: AiInterpretRequest): boolean {
  if (scope.kind !== "cvp" || typeof scope.inputs !== "object" || scope.inputs === null)
    return false;
  const keys = Object.keys(scope.inputs);
  return keys.length === 5 && cvpInputIssues(scope.inputs).length === 0;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readCvpContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<CvpContext> {
  if (input.scope.kind !== "cvp") throw new TypeError("cvp scope expected");
  const { price, unitVariableCost, fixedCost, targetProfit, actualVolume } = input.scope.inputs;
  const inputs = { price, unitVariableCost, fixedCost, targetProfit, actualVolume };
  return {
    scope: "cvp",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateCvp(inputs),
  };
}
