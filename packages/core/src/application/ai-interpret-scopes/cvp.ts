import {
  type CvpFactor,
  calculateCvp,
  cvpInputIssues,
  cvpInputKeys,
  type CvpInputs,
  type CvpResult,
  cvpMostSensitive,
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
  /** AUDIT-07 (D1157): `cvpMostSensitive`, for the AI only; empty when invalid or profit ≤ 0. */
  readonly mostSensitive: readonly CvpFactor[];
}

/** The five well-formed decimal strings, or undefined for any other shape (the contract is light). */
function cvpInputsOf({ scope }: AiInterpretRequest): CvpInputs | undefined {
  if (scope.kind !== "cvp") return undefined;
  const { inputs } = scope;
  if (Object.keys(inputs).length !== cvpInputKeys.length || cvpInputIssues(inputs).length > 0)
    return undefined;
  // Checked above: exactly the five keys, each a well-formed decimal string.
  const { price, unitVariableCost, fixedCost, targetProfit, actualVolume } = inputs as Record<
    keyof CvpInputs,
    string
  >;
  return { price, unitVariableCost, fixedCost, targetProfit, actualVolume };
}

/** The scope's inputs are exactly the five well-formed decimal strings. */
export function acceptsCvp(input: AiInterpretRequest): boolean {
  return cvpInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readCvpContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<CvpContext> {
  const inputs = cvpInputsOf(input);
  if (!inputs) throw new TypeError("cvp scope expected");
  return {
    scope: "cvp",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateCvp(inputs),
    mostSensitive: cvpMostSensitive(inputs),
  };
}
