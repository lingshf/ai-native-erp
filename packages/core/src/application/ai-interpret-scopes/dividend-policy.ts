import {
  calculateDividendPolicy,
  type DividendPolicyContextResult,
  type DividendPolicyInput,
  dividendPolicyClaimFigures,
  dividendPolicyClaimText,
  dividendPolicyContextResult,
  dividendPolicyInputSchema,
  dividendPolicyPayoutText,
  dividendPolicyTeaching,
} from "../dividend-policy.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-68 `dividendPolicy` (D1265): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included. With no whole-set rule there is nothing to refuse.
 */
export interface DividendPolicyContext {
  readonly scope: "dividendPolicy";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: DividendPolicyInput;
  readonly result: DividendPolicyContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function dividendPolicyInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "dividendPolicy") return undefined;
  const parsed = dividendPolicyInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the four inputs, every field rule met. */
export function acceptsDividendPolicy(request: AiInterpretRequest): boolean {
  return dividendPolicyInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1265). */
export async function readDividendPolicyContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<DividendPolicyContext> {
  const input = dividendPolicyInputOf(request);
  const calculated = input ? calculateDividendPolicy(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("dividendPolicy scope expected");
  return {
    scope: "dividendPolicy",
    teaching: request.teaching,
    language: request.language,
    input,
    result: dividendPolicyContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `dividendPolicyClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const dividendPolicyInstructions = [
  "Interpret MA-28's comparison of two dividend policies in `context.result` for an accountant,",
  "in plain text only. A company earned `input.netIncome` this year and needs",
  "`input.investmentRequirement` for next year's investment; `targetEquityRatio` is the equity",
  "share of the target capital structure and `payoutRatio` the fixed payout ratio, both",
  "percentages. `result.equityNeed` is the equity the investment needs; under the residual",
  "policy net income meets it first and only the rest is paid: `residualDividend`,",
  "`residualRetained`, and `externalEquity` the new equity to raise when net income falls",
  "short. Under the fixed payout policy `fixedDividend` is that share of net income and",
  "`fixedRetained` the rest. `difference` is the residual dividend less the fixed one",
  "(positive means the residual policy pays more). Amounts are yuan. Answer in this order",
  "(D1265): the facts (net income, the investment and the equity share); the claims listed at",
  "the end of this instruction; both policies' retained earnings; then the principles. Say each",
  "amount once. Say only those claims. Never discuss a constant or steadily growing dividend",
  "policy, a low regular dividend plus extras, stock dividends, stock splits or repurchases,",
  "dividend theories (tax differential, signalling, bird in the hand), dividends per share, an",
  "optimal dividend policy or which policy is better, the statutory surplus reserve limits or",
  "whether there is enough cash. Do not discuss posting. Figures are decimal strings.",
  ...dividendPolicyTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function dividendPolicyClaimsInstruction(context: DividendPolicyContext) {
  const figures = dividendPolicyClaimFigures(
    context.result,
    dividendPolicyPayoutText(context.input.payoutRatio),
  );
  const text = dividendPolicyClaimText("en", context.result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-68 (D1265): the registry entry; one row; nothing is refused. */
export const dividendPolicyScope = {
  accepts: acceptsDividendPolicy,
  read: readDividendPolicyContext,
  rows: () => 1,
  maxRows: 1,
  claims: (context: AiInterpretContext) =>
    context.scope === "dividendPolicy" ? dividendPolicyClaimsInstruction(context) : "",
};
