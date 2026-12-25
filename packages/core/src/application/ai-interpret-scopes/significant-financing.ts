import {
  type SignificantFinancingContextResult,
  type SignificantFinancingInput,
  calculateSignificantFinancing,
  significantFinancingClaimFigures,
  significantFinancingClaimSentences,
  significantFinancingContextResult,
  significantFinancingInputSchema,
  significantFinancingTeaching,
} from "../significant-financing.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-98 `significantFinancing` (D1364): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included (7 keys). There is no whole-set rule, so a
 * valid input always has a result and nothing is refused.
 */
export interface SignificantFinancingContext {
  readonly scope: "significantFinancing";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: SignificantFinancingInput;
  readonly result: SignificantFinancingContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function significantFinancingInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "significantFinancing") return undefined;
  const parsed = significantFinancingInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the four inputs, every field rule met. */
export function acceptsSignificantFinancing(request: AiInterpretRequest): boolean {
  return significantFinancingInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1364). */
export async function readSignificantFinancingContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<SignificantFinancingContext> {
  const input = significantFinancingInputOf(request);
  const calculated = input ? calculateSignificantFinancing(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("significantFinancing scope expected");
  return {
    scope: "significantFinancing",
    teaching: request.teaching,
    language: request.language,
    input,
    result: significantFinancingContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `significantFinancingClaimsInstruction` the claims this result allows.
 */
export const significantFinancingInstructions = [
  "Interpret FA-48's significant financing component in `context.result` for an accountant, in",
  "plain text only. `input.timing` is `deferred` (goods first, one payment `years` later) or",
  "`advance` (one payment first, goods `years` later); `consideration` K excludes sales tax and",
  "`discountRate` r is the user's own rate in percent. With an interval of one year or less the",
  "financing component is ignored and `transactionPrice` P = K. Otherwise P = K ÷ (1 + r)^n when",
  "deferred and K × (1 + r)^n in advance, and `financingComponent` = |K − P| is spread year by",
  "year by the effective interest method: interest income on the amortised cost when deferred,",
  "interest expense added to the contract liability in advance. `firstYear*` and `lastYear*` are",
  "the first and last years' interest and closing balance, null under the expedient. Each figure",
  "is rounded on its own from its exact value, so shown rows may differ from their totals by",
  "0.01. Answer in this order (D1364): the facts (the four inputs); the method sentence, the",
  "claims and the closing sentence listed at the end of this instruction; then the principles.",
  "Say only those claims. Never judge the discount rate, never discuss journal entries, variable",
  "consideration, refunds, loyalty points, costs to obtain a contract, sales tax, bad debts,",
  "leasing or bond investments, and give no advice or assurance. Do not discuss posting. Figures",
  "are decimal strings.",
  ...significantFinancingTeaching("en"),
].join(" ");

/** The claims this result allows: the method, claim and closing words, in order. */
export function significantFinancingClaimsInstruction(
  input: SignificantFinancingInput,
  result: SignificantFinancingContextResult,
) {
  const figures = significantFinancingClaimFigures(result, input);
  const text = significantFinancingClaimSentences("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-98 (D1364): the registry entry; one row; there is no refusal, only field problems. */
export const significantFinancingScope = {
  accepts: acceptsSignificantFinancing,
  read: readSignificantFinancingContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "significantFinancing"
      ? significantFinancingClaimsInstruction(context.input, context.result)
      : "",
};
