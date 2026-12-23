import {
  calculatePortfolioRisk,
  type PortfolioRiskContextResult,
  type PortfolioRiskInput,
  portfolioRiskClaimFigures,
  portfolioRiskClaimText,
  portfolioRiskContextResult,
  portfolioRiskInputSchema,
  portfolioRiskTeaching,
} from "../portfolio-risk.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-83 `portfolioRisk` (D1322): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included. There is no whole-set rule, so nothing is refused.
 */
export interface PortfolioRiskContext {
  readonly scope: "portfolioRisk";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: PortfolioRiskInput;
  readonly result: PortfolioRiskContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function portfolioRiskInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "portfolioRisk") return undefined;
  const parsed = portfolioRiskInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the six inputs, every field rule met. */
export function acceptsPortfolioRisk(request: AiInterpretRequest): boolean {
  return portfolioRiskInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1322). */
export async function readPortfolioRiskContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<PortfolioRiskContext> {
  const input = portfolioRiskInputOf(request);
  const calculated = input ? calculatePortfolioRisk(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("portfolioRisk scope expected");
  return {
    scope: "portfolioRisk",
    teaching: request.teaching,
    language: request.language,
    input,
    result: portfolioRiskContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `portfolioRiskClaimsInstruction` the claim this result allows (rules 23, 27).
 */
export const portfolioRiskInstructions = [
  "Interpret MA-38's two-security portfolio in `context.result` for a manager, in plain text",
  "only. `input.returnA` and `returnB` are the expected returns of securities A and B in",
  "percent, `stdDevA` and `stdDevB` their standard deviations in percent, `weightA` the share",
  "invested in A in percent (B holds the rest; no short selling or borrowing) and `correlation`",
  "the correlation coefficient of their returns, from −1 to 1. `result.weightB` is the share in",
  "B; `portfolioReturn` the weighted average of the two expected returns, which the correlation",
  "does not change; `portfolioStdDev` the square root of w²σA² + (1 − w)²σB² + 2w(1 − w)ρσAσB;",
  "`weightedStdDev` the weighted average of the two standard deviations, all in percent. Each is",
  "rounded on its own from exact values, and the claim is judged on the exact values, so equal",
  "shown figures may still differ. Answer in this order (D1322): the facts (the six inputs); the",
  "method sentence and the claim listed at the end of this instruction; then the principles.",
  "Say only that claim. Never discuss the capital asset pricing model or beta, efficient",
  "frontiers or the capital market line, the cost of capital, which security to buy or sell or",
  "how much, and never call any portfolio optimal or better. Do not discuss posting. Figures are",
  "decimal strings.",
  ...portfolioRiskTeaching("en"),
].join(" ");

/** The claim this result allows: the method and claim words for `result`, in the answer's order. */
export function portfolioRiskClaimsInstruction(
  input: PortfolioRiskInput,
  result: PortfolioRiskContextResult,
) {
  const figures = portfolioRiskClaimFigures(result, input);
  const text = portfolioRiskClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-83 (D1322): the registry entry; one row; no whole-set rule, so no refusal. */
export const portfolioRiskScope = {
  accepts: acceptsPortfolioRisk,
  read: readPortfolioRiskContext,
  rows: () => 1,
  maxRows: 1,
  claims: (context: AiInterpretContext) =>
    context.scope === "portfolioRisk"
      ? portfolioRiskClaimsInstruction(context.input, context.result)
      : "",
};
