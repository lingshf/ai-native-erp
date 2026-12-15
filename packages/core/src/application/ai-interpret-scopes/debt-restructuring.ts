import {
  calculateDebtRestructuring,
  type DebtRestructuringContextResult,
  type DebtRestructuringInput,
  debtRestructuringClaimFigures,
  debtRestructuringClaimText,
  debtRestructuringContextResult,
  debtRestructuringInputSchema,
  debtRestructuringPrinciple,
} from "../debt-restructuring.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-59 `debtRestructuring` (D1225): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included.
 */
export interface DebtRestructuringContext {
  readonly scope: "debtRestructuring";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: DebtRestructuringInput;
  readonly result: DebtRestructuringContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function debtRestructuringInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "debtRestructuring") return undefined;
  const parsed = debtRestructuringInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the chosen method's inputs, every field and cross-field rule met. */
export function acceptsDebtRestructuring(request: AiInterpretRequest): boolean {
  return debtRestructuringInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1225). */
export async function readDebtRestructuringContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<DebtRestructuringContext> {
  const input = debtRestructuringInputOf(request);
  const calculated = input ? calculateDebtRestructuring(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("debtRestructuring scope expected");
  return {
    scope: "debtRestructuring",
    teaching: request.teaching,
    language: request.language,
    input,
    result: debtRestructuringContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `debtRestructuringClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const debtRestructuringInstructions = [
  "Interpret FA-30's debt restructuring (CAS 12, 2019) in `context.result` for an accountant, in",
  "plain text only. `input.method` is `asset` (the debtor settles with inventory of carrying",
  "amount `inventoryCarrying` K) or `equity` (the debt becomes `shares` N of par `parValue` P at",
  "fair value `sharePrice` S each); `balance` B is the receivable, `allowance` A its bad debt",
  "allowance, `fairValue` F the claim's fair value and `fees` T the creditor's related fees, all",
  "in yuan. `creditor.carrying` = B − A, `creditor.cost` = F + T and `creditor.gain` = F − (B − A).",
  "`debtor.gain` = B − K, or B − N × S with `debtor.fairValue` = N × S, `shareCapital` = N × P",
  "and `premium` the difference. A negative gain is a loss. Answer in this order (D1225): the",
  "method with B, A and F; the creditor's cost and carrying amount; the creditor claim listed at",
  "the end of this instruction; the debtor's K, or the shares' fair value, share capital and",
  "premium; the debtor claim; then the principles. Say each amount once and do not restate the",
  "journal entries. Say only those claims. Never say the creditor measures the assets received",
  "at their own fair value, that the creditor's loss equals the debtor's gain, that a gain goes",
  "to non-operating income, that the allowance is reversed, or anything about income tax or",
  "deferred tax. Do not discuss posting. Figures are decimal strings.",
  debtRestructuringPrinciple("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function debtRestructuringClaimsInstruction({
  result,
}: Pick<DebtRestructuringContext, "result">): string {
  const text = debtRestructuringClaimText(
    "en",
    result.method,
    result.claims,
    debtRestructuringClaimFigures(result),
  );
  return `Claims allowed for this result: ${text.creditor} ${text.debtor}`;
}

/** FAMA-59 (D1225): the registry entry; one row; there is no refusal, only field problems. */
export const debtRestructuringScope = {
  accepts: acceptsDebtRestructuring,
  read: readDebtRestructuringContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "debtRestructuring" ? debtRestructuringClaimsInstruction(context) : "",
};
