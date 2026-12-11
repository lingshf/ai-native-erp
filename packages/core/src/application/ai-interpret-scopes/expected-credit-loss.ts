import {
  calculateExpectedCreditLoss,
  type ExpectedCreditLossContextResult,
  type ExpectedCreditLossInputs,
  expectedCreditLossContextResult,
} from "@erp/core/contracts/expected-credit-loss";
import { expectedCreditLossInputSchema } from "@erp/core/contracts/expected-credit-loss-schema";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-36 `expectedCreditLoss` (D1070): the only keys sent for this scope. The request's inputs as
 * they passed the strict schema and the result the server recomputes from them with the page's own
 * function: rows 1, 2 and m of the assessments and three totals. No company name or code, balance,
 * voucher, ledger, sample id, full table, journal entry, rate or carrying amount.
 */
export interface ExpectedCreditLossContext {
  readonly scope: "expectedCreditLoss";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: ExpectedCreditLossInputs;
  readonly result: ExpectedCreditLossContextResult;
}

/** The well-formed inputs within each carrying amount, or undefined; the route parsed them alike. */
function expectedCreditLossInputsOf({
  scope,
}: AiInterpretRequest): ExpectedCreditLossInputs | undefined {
  if (scope.kind !== "expectedCreditLoss") return undefined;
  const parsed = expectedCreditLossInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; a set with no effective rate is still interpreted with a 200. */
export function acceptsExpectedCreditLoss(input: AiInterpretRequest): boolean {
  return expectedCreditLossInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readExpectedCreditLossContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<ExpectedCreditLossContext> {
  const inputs = expectedCreditLossInputsOf(input);
  const calculated = inputs && calculateExpectedCreditLoss(inputs);
  if (!inputs || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("expectedCreditLoss scope expected");
  return {
    scope: "expectedCreditLoss",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: expectedCreditLossContextResult(calculated),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D1070): no credit judgement, POCI assets, measurement or posting.
 */
export const expectedCreditLossInstructions = [
  "Interpret the three-stage impairment of a debt investment at amortised cost in `context.result`",
  "for a financial accountant, in plain text only. When `status` is `invalid`, explain from",
  "`reason` that no effective rate exists and quote no figures. Otherwise say stage 1 recognises",
  "12-month expected credit losses and stages 2 and 3 lifetime losses, both as given by the user.",
  "Each period's `interestBasis` follows the stage at the end of the period before: after stage 3",
  "interest is earned on the amortised cost `interestBasisAmount`, so it changes only from the next",
  "period. Walk through `excerpt` of `assessmentRows` periods: `allowanceUnwinding` is interest at",
  "the gross amount not recognised, added to the allowance, so `impairment` plus",
  "`allowanceUnwinding` takes the allowance from the last period's `expectedLoss` to this one's; a",
  "positive `impairment` is a charge, a negative one a reversal, and 0.00 is neither. Quote",
  "`totalInterestIncome`, `totalImpairment` and",
  "`closingLossAllowance`. Never multiply or subtract shown values. Do not judge credit risk,",
  "estimate losses, discuss purchased or originated credit-impaired assets or posting. Amounts are",
  "decimal strings.",
].join(" ");

/** FAMA-36 (D1070): the registry entry; one row; a whole-set refusal is interpreted, not refused. */
export const expectedCreditLossScope = {
  accepts: acceptsExpectedCreditLoss,
  read: readExpectedCreditLossContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
};
