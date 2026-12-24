import {
  calculateGradualSupply,
  type GradualSupplyContextResult,
  type GradualSupplyInput,
  type GradualSupplyInvalid,
  gradualSupplyClaimFigures,
  gradualSupplyClaimText,
  gradualSupplyContextResult,
  gradualSupplyInputSchema,
  gradualSupplyMethodText,
  gradualSupplyTeaching,
} from "../gradual-supply.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-95 `gradualSupply` (D1353): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as MA-43's).
 */
export interface GradualSupplyContext {
  readonly scope: "gradualSupply";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: GradualSupplyInput;
  readonly result: GradualSupplyContextResult | GradualSupplyInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function gradualSupplyInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "gradualSupply") return undefined;
  const parsed = gradualSupplyInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the eight inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsGradualSupply(request: AiInterpretRequest): boolean {
  return gradualSupplyInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1353). */
export async function readGradualSupplyContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<GradualSupplyContext> {
  const input = gradualSupplyInputOf(request);
  const calculated = input ? calculateGradualSupply(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("gradualSupply scope expected");
  return {
    scope: "gradualSupply",
    teaching: request.teaching,
    language: request.language,
    input,
    result: calculated.status === "invalid" ? calculated : gradualSupplyContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function gradualSupplyRefusal(context: AiInterpretContext) {
  if (context.scope !== "gradualSupply" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `gradualSupplyClaimsInstruction` the claims this result allows.
 */
export const gradualSupplyInstructions = [
  "Interpret MA-44's economic lot with gradual supply and its make-or-buy comparison in",
  "`context.result` for a manager, in plain text only. `input` holds the annual demand D, the",
  "daily usage d and the carrying rate in percent; for making, the setup cost K per run, the unit",
  "cost and the daily output p; for buying, the order cost per order and the unit price.",
  "`result.make` follows the gradual supply model with f = 1 − d/p and `result.buy` the basic",
  "model with f = 1: `carryingCost` Kc = unit cost × carrying rate, `lot` = √(2KD ÷ (Kc × f)),",
  "`deliveryDays` = lot ÷ p (making only), `peakStock` = lot × f, `averageStock` = half of it,",
  "`lotsPerYear` = D ÷ lot, `inventoryCost` = √(2KD × Kc × f), `acquisitionCost` = D × unit cost",
  "and `totalCost` = acquisition cost + inventory cost. Each value is rounded on its own from its",
  "exact value and the claims are judged on exact values, so totals shown equal may still differ",
  "and a carrying cost per unit may show 0.00.",
  "Answer in this order (D1353): the facts (the eight inputs); the method sentence and the claims",
  "listed at the end of this instruction; then the principles. Say only those claims. Never",
  "discuss journal entries, quantity discounts, shortages or safety stock, never round a lot to",
  "whole units, never guarantee anything and never recommend making or buying or call an option",
  "optimal or best. Do not discuss posting. Figures are decimal strings.",
  ...gradualSupplyTeaching("en"),
].join(" ");

/** The claims this result allows: the method and claim words, in order. */
export function gradualSupplyClaimsInstruction(
  input: GradualSupplyInput,
  result: GradualSupplyContextResult,
) {
  const figures = gradualSupplyClaimFigures(result, input);
  const text = [
    gradualSupplyMethodText("en", figures),
    ...gradualSupplyClaimText("en", result.claims),
  ];
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-95 (D1353): the registry entry; one row; the whole-set rule is refused (as MA-43's). */
export const gradualSupplyScope = {
  accepts: acceptsGradualSupply,
  read: readGradualSupplyContext,
  rows: () => 1,
  maxRows: 1,
  refusal: gradualSupplyRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "gradualSupply" && !("status" in context.result)
      ? gradualSupplyClaimsInstruction(context.input, context.result)
      : "",
};
