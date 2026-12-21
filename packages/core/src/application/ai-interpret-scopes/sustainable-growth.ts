import {
  calculateSustainableGrowth,
  type SustainableGrowthContextResult,
  type SustainableGrowthInput,
  type SustainableGrowthInvalid,
  sustainableGrowthClaimFigures,
  sustainableGrowthClaimInputs,
  sustainableGrowthClaimText,
  sustainableGrowthContextResult,
  sustainableGrowthInputSchema,
  sustainableGrowthTeaching,
} from "../sustainable-growth.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-80 `sustainableGrowth` (D1316): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as FA-38's).
 */
export interface SustainableGrowthContext {
  readonly scope: "sustainableGrowth";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: SustainableGrowthInput;
  readonly result: SustainableGrowthContextResult | SustainableGrowthInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function sustainableGrowthInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "sustainableGrowth") return undefined;
  const parsed = sustainableGrowthInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the five inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsSustainableGrowth(request: AiInterpretRequest): boolean {
  return sustainableGrowthInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1316). */
export async function readSustainableGrowthContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<SustainableGrowthContext> {
  const input = sustainableGrowthInputOf(request);
  const calculated = input ? calculateSustainableGrowth(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("sustainableGrowth scope expected");
  return {
    scope: "sustainableGrowth",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : sustainableGrowthContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function sustainableGrowthRefusal(context: AiInterpretContext) {
  if (context.scope !== "sustainableGrowth" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `sustainableGrowthClaimsInstruction` the claim this result allows (rules 23, 27).
 */
export const sustainableGrowthInstructions = [
  "Interpret MA-36's sustainable growth rate in `context.result` for a manager, in plain text",
  "only. `input.profitMargin` is the net profit margin in percent, `assetTurnover` the total asset",
  "turnover on closing balances, `equityMultiplier` the equity multiplier on closing balances,",
  "`retentionRatio` the share of profit retained in percent and `plannedGrowth` the planned sales",
  "growth in percent. `result.returnOnEquity` is return on equity, `sustainableGrowth` the",
  "sustainable growth rate on closing equity, ROE × b ÷ (1 − ROE × b), and `requiredRetention`",
  "the retention ratio the planned growth needs with the other three ratios unchanged, all in",
  "percent; each is rounded on its own from exact values, and the claim is judged on the exact",
  "values, so equal shown rates may still exceed. Answer in this order (D1316): the facts (the",
  "five inputs); the method sentence and the claim listed at the end of this instruction; then",
  "the principles. Say only that claim. Never discuss the opening-equity formula or its figures,",
  "the internal growth rate, the external financing ratio or amount, how many shares to issue or",
  "how much to borrow, and never advise whether the company should or should not grow, or call",
  "any choice best or better. Do not discuss posting. Figures are decimal strings.",
  ...sustainableGrowthTeaching("en"),
].join(" ");

/** The claim this result allows: the method and claim words for `result`, in the answer's order. */
export function sustainableGrowthClaimsInstruction(
  input: SustainableGrowthInput,
  result: SustainableGrowthContextResult,
) {
  const figures = sustainableGrowthClaimFigures(result, sustainableGrowthClaimInputs(input));
  const text = sustainableGrowthClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-80 (D1316): the registry entry; one row; the whole-set rule is refused (as FA-38's). */
export const sustainableGrowthScope = {
  accepts: acceptsSustainableGrowth,
  read: readSustainableGrowthContext,
  rows: () => 1,
  maxRows: 1,
  refusal: sustainableGrowthRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "sustainableGrowth" && !("status" in context.result)
      ? sustainableGrowthClaimsInstruction(context.input, context.result)
      : "",
};
