import {
  calculateErrorCorrection,
  type ErrorCorrectionContextResult,
  type ErrorCorrectionInput,
  errorCorrectionClaimFigures,
  errorCorrectionClaimText,
  errorCorrectionContextResult,
  errorCorrectionInputSchema,
  errorCorrectionTeaching,
} from "../error-correction.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-67 `errorCorrection` (D1263): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included. With no whole-set rule there is nothing to refuse.
 */
export interface ErrorCorrectionContext {
  readonly scope: "errorCorrection";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: ErrorCorrectionInput;
  readonly result: ErrorCorrectionContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function errorCorrectionInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "errorCorrection") return undefined;
  const parsed = errorCorrectionInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the five inputs, every field rule met. */
export function acceptsErrorCorrection(request: AiInterpretRequest): boolean {
  return errorCorrectionInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1263). */
export async function readErrorCorrectionContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<ErrorCorrectionContext> {
  const input = errorCorrectionInputOf(request);
  const calculated = input ? calculateErrorCorrection(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("errorCorrection scope expected");
  return {
    scope: "errorCorrection",
    teaching: request.teaching,
    language: request.language,
    input,
    result: errorCorrectionContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `errorCorrectionClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const errorCorrectionInstructions = [
  "Interpret FA-35's prior-period error correction (CAS 28) in `context.result` for an",
  "accountant, in plain text only. This year an error in last year's expense was found after",
  "last year's statements were issued: `input.recordedExpense` was recorded and",
  "`input.correctExpense` should have been. `input.material` says whether the error is",
  "material: if yes it is restated retrospectively through the prior-year profit and loss",
  "adjustment, restating opening retained earnings and the comparative figures; if no it is",
  "corrected in current-period profit or loss and opening retained earnings are not adjusted.",
  "`taxRate` and `reserveRate` are percentages. `result.expenseAdjustment` is the pre-tax",
  "expense adjustment C − B (positive means the prior profit was overstated);",
  "`taxExpenseReduction` the income tax expense change, `netProfitReduction` the net profit",
  "change, `surplusReserveReduction` the opening statutory surplus reserve change and",
  "`retainedEarningsReduction` the opening undistributed profit change, all signed like the",
  "expense adjustment; the last two are zero for an immaterial error. Amounts are yuan. Answer",
  "in this order (D1263): the facts (the recorded and correct expenses and the two rates); the",
  "claims listed at the end of this instruction; the tax, net profit, surplus reserve and",
  "undistributed profit changes; then the principles. Say each amount once. Say only those",
  "claims. Never split the tax change between tax payable and deferred tax; never discuss the",
  "cash flow statement, disclosures in the notes, changes in accounting policies or estimates,",
  "or a restatement that is impracticable. For a material error never say it adjusts this",
  "year's profit; for an immaterial error never say restated or opening undistributed profit",
  "decreases. Do not discuss posting. Figures are decimal strings.",
  ...errorCorrectionTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function errorCorrectionClaimsInstruction(result: ErrorCorrectionContextResult) {
  const text = errorCorrectionClaimText("en", result.claims, errorCorrectionClaimFigures(result));
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-67 (D1263): the registry entry; one row; nothing is refused. */
export const errorCorrectionScope = {
  accepts: acceptsErrorCorrection,
  read: readErrorCorrectionContext,
  rows: () => 1,
  maxRows: 1,
  claims: (context: AiInterpretContext) =>
    context.scope === "errorCorrection" ? errorCorrectionClaimsInstruction(context.result) : "",
};
