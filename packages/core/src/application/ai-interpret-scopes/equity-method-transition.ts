import {
  calculateEquityMethodTransition,
  type EquityMethodTransitionContextResult,
  type EquityMethodTransitionInput,
  type EquityMethodTransitionInvalid,
  equityMethodTransitionClaimFigures,
  equityMethodTransitionClaimText,
  equityMethodTransitionContextResult,
  equityMethodTransitionFieldText,
  equityMethodTransitionInputSchema,
  equityMethodTransitionTeaching,
} from "../equity-method-transition.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-86 `equityMethodTransition` (D1331): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included; or the whole-set rule it breaks, which is
 * refused before the model is asked (as FA-41's).
 */
export interface EquityMethodTransitionContext {
  readonly scope: "equityMethodTransition";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: EquityMethodTransitionInput;
  readonly result: EquityMethodTransitionContextResult | EquityMethodTransitionInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function equityMethodTransitionInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "equityMethodTransition") return undefined;
  const parsed = equityMethodTransitionInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the ten inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsEquityMethodTransition(request: AiInterpretRequest): boolean {
  return equityMethodTransitionInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1331). */
export async function readEquityMethodTransitionContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<EquityMethodTransitionContext> {
  const input = equityMethodTransitionInputOf(request);
  const calculated = input ? calculateEquityMethodTransition(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("equityMethodTransition scope expected");
  return {
    scope: "equityMethodTransition",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid"
        ? calculated
        : equityMethodTransitionContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function equityMethodTransitionRefusal(context: AiInterpretContext) {
  if (context.scope !== "equityMethodTransition" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `equityMethodTransitionClaimsInstruction` the claims this result allows (rules 23,
 * 27).
 */
export const equityMethodTransitionInstructions = [
  "Interpret FA-42's change from the cost method to the equity method in `context.result` for an",
  "accountant, in plain text only: a parent sold part of a subsidiary, lost control and keeps",
  "significant influence or joint control over the rest. `input.originalCost` and",
  "`originalPercent` are the investment before the sale; `acquisitionFairNetAssets` is the",
  "investee's identifiable net assets at fair value when acquired; `disposedPercent` was sold",
  "for `disposalProceeds`; `priorProfit` (a loss is negative) and `priorDividends` are the",
  "investee's earlier years since acquisition, `currentProfit` this year before the sale and",
  "`ociChange` its other comprehensive income since acquisition; `reserveRate` is the surplus",
  "reserve percentage. Percentages are percentages. `result.remainingPercent` is the percentage",
  "kept; `disposedCarryingAmount` is the cost of the part sold and `disposalGain` the proceeds",
  "less it (a loss is negative); `remainingCost` is the cost kept and `retainedFairShare` its",
  "share of the acquisition-date fair net assets; `costLessShare` is their difference (goodwill",
  "is positive) and `costAdjustment` the amount a lower cost is raised by; `priorShare`,",
  "`currentShare` and `ociShare` are the retained shares of earlier profit less dividends, this",
  "year's profit and OCI; `adjustedCarryingAmount` is the carrying amount after the",
  "retrospective adjustment; `retainedEarningsAdjustment` is split into `surplusReserve` and",
  "`undistributedProfit`; `investmentIncome` is the disposal gain plus `currentShare`. Answer in",
  "this order (D1331): the facts (the ten inputs); the retained percentage, the retained",
  "earnings adjustment, this year's share to investment income, the OCI share and the adjusted",
  "carrying amount; the claims listed at the end of this instruction; then the principles. Say",
  "only those claims. Never discuss consolidated statements or remeasuring the retained interest",
  "at fair value, a retained interest that becomes a financial asset or an acquisition that",
  "moves the equity method to the cost method, journal entries or posting, tax effects, or",
  "whether the sale or its price is advisable, and give no advice or assurance. Figures are",
  "decimal strings.",
  ...equityMethodTransitionTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result` and the proceeds typed. */
export function equityMethodTransitionClaimsInstruction(context: EquityMethodTransitionContext) {
  if ("status" in context.result) return "";
  const figures = equityMethodTransitionClaimFigures({
    ...context.result,
    disposalProceeds: equityMethodTransitionFieldText(context.input.disposalProceeds),
  });
  const sentences = equityMethodTransitionClaimText("en", context.result.claims, figures);
  return `Claims allowed for this result: ${sentences.join(" ")}`;
}

/** FAMA-86 (D1331): the registry entry; one row; the whole-set rules are refused (as FA-41's). */
export const equityMethodTransitionScope = {
  accepts: acceptsEquityMethodTransition,
  read: readEquityMethodTransitionContext,
  rows: () => 1,
  maxRows: 1,
  refusal: equityMethodTransitionRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "equityMethodTransition"
      ? equityMethodTransitionClaimsInstruction(context)
      : "",
};
