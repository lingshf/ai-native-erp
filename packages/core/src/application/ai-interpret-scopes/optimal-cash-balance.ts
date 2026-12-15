import {
  calculateOptimalCashBalance,
  type OptimalCashBalanceContextResult,
  type OptimalCashBalanceInput,
  optimalCashBalanceClaimFigures,
  optimalCashBalanceClaimText,
  optimalCashBalanceContextResult,
  optimalCashBalanceInputSchema,
  optimalCashBalancePrinciple,
} from "../optimal-cash-balance.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-61 `optimalCashBalance` (D1233): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included.
 */
export interface OptimalCashBalanceContext {
  readonly scope: "optimalCashBalance";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: OptimalCashBalanceInput;
  readonly result: OptimalCashBalanceContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function optimalCashBalanceInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "optimalCashBalance") return undefined;
  const parsed = optimalCashBalanceInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the four inputs, every field valid. */
export function acceptsOptimalCashBalance(request: AiInterpretRequest): boolean {
  return optimalCashBalanceInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1233). */
export async function readOptimalCashBalanceContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<OptimalCashBalanceContext> {
  const input = optimalCashBalanceInputOf(request);
  const calculated = input ? calculateOptimalCashBalance(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("optimalCashBalance scope expected");
  return {
    scope: "optimalCashBalance",
    teaching: request.teaching,
    language: request.language,
    input,
    result: optimalCashBalanceContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `optimalCashBalanceClaimsInstruction` the claim this result allows (rules 23, 27).
 */
export const optimalCashBalanceInstructions = [
  "Interpret MA-26's optimal cash balance by the inventory (Baumol) model in `context.result` for",
  "an accountant, in plain text only. `input` holds the annual cash requirement T, the cost F of",
  "each conversion between cash and securities, the opportunity cost rate K (the percent itself)",
  "and the current cash balance C0; amounts are yuan. `optimal` is the column at C* = √(2TF/K)",
  "rounded once to 0.01 and `current` the column at C0; each holds the `balance`, the",
  "`opportunityCost` C/2 × K and the `transactionCost` T/C × F, each rounded once to 0.01, the",
  "`totalCost` (their exact sum rounded once, so it may differ from the two shown by 0.01) and",
  "the `conversions` T/C to two places. `delta` is the current total less the optimal total,",
  "signed. Answer in this order: T, F and K; C*, written as C* = √(2TF/K) ≈ the value, with its",
  "costs and conversions; C0 with its total cost and conversions; delta and the claim listed at",
  "the end of this instruction; then the principles. Say only that claim and say delta with its",
  "sign and no direction words. Never say that holding more cash is safer, that C* minimises the",
  "opportunity or the transaction cost, or that any other balance must cost more; never discuss",
  "the random (Miller-Orr) model, statutory or bank interest rates, income tax, cash discounts or",
  "receivables. Do not discuss posting. Figures are decimal strings.",
  optimalCashBalancePrinciple("en"),
].join(" ");

/** The claim this result allows: the claim words for `result.claims`. */
export function optimalCashBalanceClaimsInstruction({
  result,
}: Pick<OptimalCashBalanceContext, "result">): string {
  const figures = optimalCashBalanceClaimFigures(result);
  const text = optimalCashBalanceClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text}`;
}

/** FAMA-61 (D1233): the registry entry; one row; there is no refusal, only field problems. */
export const optimalCashBalanceScope = {
  accepts: acceptsOptimalCashBalance,
  read: readOptimalCashBalanceContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "optimalCashBalance" ? optimalCashBalanceClaimsInstruction(context) : "",
};
