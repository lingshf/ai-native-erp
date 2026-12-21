import {
  type BusinessCombinationContextResult,
  type BusinessCombinationInput,
  businessCombinationClaimFigures,
  businessCombinationClaimInputs,
  businessCombinationClaimText,
  businessCombinationContextResult,
  businessCombinationInputSchema,
  businessCombinationTeaching,
  calculateBusinessCombination,
} from "../business-combination.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-79 `businessCombination` (D1315): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included; the entry never. With no whole-set rule there
 * is nothing to refuse.
 */
export interface BusinessCombinationContext {
  readonly scope: "businessCombination";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: BusinessCombinationInput;
  readonly result: BusinessCombinationContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function businessCombinationInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "businessCombination") return undefined;
  const parsed = businessCombinationInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the six inputs, every field rule met. */
export function acceptsBusinessCombination(request: AiInterpretRequest): boolean {
  return businessCombinationInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1315). */
export async function readBusinessCombinationContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<BusinessCombinationContext> {
  const input = businessCombinationInputOf(request);
  const calculated = input ? calculateBusinessCombination(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("businessCombination scope expected");
  return {
    scope: "businessCombination",
    teaching: request.teaching,
    language: request.language,
    input,
    result: businessCombinationContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `businessCombinationClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const businessCombinationInstructions = [
  "Interpret FA-39's business combination in `context.result` for an accountant, in plain text",
  "only. On the combination date the acquirer pays `input.consideration` in cash for",
  "`input.sharePercent` percent of the acquiree. `input.bookNetAssets` is the acquiree's book net",
  "assets, `fairNetAssets` its identifiable net assets at fair value and `sharePremium` the",
  "acquirer's share premium. `input.controlType` is the user's choice: `nonCommon` (not under",
  "common control) or `common` (under common control). Not under common control,",
  "`result.fairShare` is the share of the net assets at fair value, `goodwill` or `bargainGain`",
  "the cost above or below it and `nonControllingInterest` the rest of the fair value. Under",
  "common control, `bookShare` is the initial cost (the share of book net assets), `difference`",
  "its gap from the price, `premiumReduced` and `retainedReduced` what reduces share premium and",
  "then retained earnings, `premiumAdded` what is added to share premium. Figures of the other",
  "type are null. Amounts are yuan. Answer in this order (D1315): the facts (the five numbers);",
  "the claims listed at the end of this instruction; then the principles. Say each amount once.",
  "Say only those claims. Never discuss goodwill impairment, eliminations or preparing",
  "consolidated statements after the combination date, business combinations achieved in",
  "stages, reverse acquisitions, deferred tax, directly attributable costs or contingent",
  "consideration, or whether the combination should be made; never judge which type a",
  "transaction is, as the user chose it. Do not discuss posting. Figures are decimal strings.",
  ...businessCombinationTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function businessCombinationClaimsInstruction(context: BusinessCombinationContext) {
  const { input, result } = context;
  const figures = businessCombinationClaimFigures(result, businessCombinationClaimInputs(input));
  const text = businessCombinationClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-79 (D1315): the registry entry; one row; nothing is refused. */
export const businessCombinationScope = {
  accepts: acceptsBusinessCombination,
  read: readBusinessCombinationContext,
  rows: () => 1,
  maxRows: 1,
  claims: (context: AiInterpretContext) =>
    context.scope === "businessCombination" ? businessCombinationClaimsInstruction(context) : "",
};
