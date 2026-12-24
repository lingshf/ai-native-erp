import {
  calculateSafetyStock,
  type SafetyStockContextResult,
  type SafetyStockInput,
  type SafetyStockInvalid,
  safetyStockClaimFigures,
  safetyStockClaimText,
  safetyStockContextResult,
  safetyStockInputSchema,
  safetyStockMethodText,
  safetyStockTeaching,
} from "../safety-stock.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-93 `safetyStock` (D1348): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as MA-42's).
 */
export interface SafetyStockContext {
  readonly scope: "safetyStock";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: SafetyStockInput;
  readonly result: SafetyStockContextResult | SafetyStockInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function safetyStockInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "safetyStock") return undefined;
  const parsed = safetyStockInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the thirteen inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsSafetyStock(request: AiInterpretRequest): boolean {
  return safetyStockInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1348). */
export async function readSafetyStockContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<SafetyStockContext> {
  const input = safetyStockInputOf(request);
  const calculated = input ? calculateSafetyStock(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("safetyStock scope expected");
  return {
    scope: "safetyStock",
    teaching: request.teaching,
    language: request.language,
    input,
    result: calculated.status === "invalid" ? calculated : safetyStockContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function safetyStockRefusal(context: AiInterpretContext) {
  if (context.scope !== "safetyStock" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `safetyStockClaimsInstruction` the claims this result allows.
 */
export const safetyStockInstructions = [
  "Interpret MA-43's safety stock in `context.result` for a manager, in plain text only. `input`",
  "holds orders per year, the stockout cost per unit short, the annual carrying cost per unit and",
  "five lead-time demand levels with their probabilities in percent. `result.meanDemand` = the",
  "sum of each demand level × its probability. Each of `result.options` takes as reorder point",
  "the mean or a higher demand level with a positive probability: `safetyStock` = reorder point −",
  "mean, `expectedShortage` per order = the sum over higher levels of (level − reorder point) ×",
  "probability, `stockoutCost` = stockout cost per unit × expected shortage × orders per year,",
  "`carryingCost` = safety stock × carrying cost per unit, and `totalCost` = the two. `result.lowest`",
  "has the lowest exact total; a tie takes the smaller safety stock. Each value is rounded on its",
  "own from its exact value and the claims are judged on exact values, so a total may differ from",
  "the sum of its shown parts by 0.01 and a shown 0.00 shortage may still be above 0.",
  "Answer in this order (D1348): the facts (the thirteen inputs); the method sentence and the",
  "claims listed at the end of this instruction; then the principles. Say only those claims.",
  "Never discuss journal entries, order quantities, service levels, normal distributions or",
  "standard deviations, never guarantee anything and never recommend a purchasing practice or",
  "call an option optimal or best. Do not discuss posting. Figures are decimal strings.",
  ...safetyStockTeaching("en"),
].join(" ");

/** The claims this result allows: the method and claim words, in order. */
export function safetyStockClaimsInstruction(
  input: SafetyStockInput,
  result: SafetyStockContextResult,
) {
  const figures = safetyStockClaimFigures(result, input);
  const text = [
    safetyStockMethodText("en", figures),
    ...safetyStockClaimText("en", result.claims, figures),
  ];
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-93 (D1348): the registry entry; one row; the whole-set rules are refused (as MA-42's). */
export const safetyStockScope = {
  accepts: acceptsSafetyStock,
  read: readSafetyStockContext,
  rows: () => 1,
  maxRows: 1,
  refusal: safetyStockRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "safetyStock" && !("status" in context.result)
      ? safetyStockClaimsInstruction(context.input, context.result)
      : "",
};
