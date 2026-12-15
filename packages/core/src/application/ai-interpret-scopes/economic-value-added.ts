import {
  type EconomicValueAddedContextResult,
  type EconomicValueAddedInput,
  calculateEconomicValueAdded,
  economicValueAddedClaimFigures,
  economicValueAddedClaimText,
  economicValueAddedContextResult,
  economicValueAddedInputSchema,
  economicValueAddedPrinciple,
} from "../economic-value-added.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-57 `economicValueAdded` (D1213 ④): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included.
 */
export interface EconomicValueAddedContext {
  readonly scope: "economicValueAdded";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: EconomicValueAddedInput;
  readonly result: EconomicValueAddedContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function economicValueAddedInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "economicValueAdded") return undefined;
  const parsed = economicValueAddedInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the eight inputs, every field valid and the adjusted capital above zero. */
export function acceptsEconomicValueAdded(request: AiInterpretRequest): boolean {
  return economicValueAddedInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1213). */
export async function readEconomicValueAddedContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<EconomicValueAddedContext> {
  const input = economicValueAddedInputOf(request);
  const calculated = input ? calculateEconomicValueAdded(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("economicValueAdded scope expected");
  return {
    scope: "economicValueAdded",
    teaching: request.teaching,
    language: request.language,
    input,
    result: economicValueAddedContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `economicValueAddedClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const economicValueAddedInstructions = [
  "Interpret MA-24's economic value added in `context.result` for an accountant, in plain text",
  "only, on the simplified basis. `input` holds amounts in yuan and percentages as the percent",
  "itself: net profit NI, interest I, the R&D adjustment R, the tax rate T, average equity E,",
  "average interest-bearing debt D, average construction in progress C and the cost rate W.",
  "`adjustment` = (I + R) × (1 − T) and `charge` = `capital` × W are each rounded once to 0.01;",
  "`nopat` = NI + adjustment, `capital` = E + D − C and `eva` = nopat − charge are exact; `roic`",
  "= nopat / capital, shown only, is null when beyond the display range. Answer in this order:",
  "the adjustment and NOPAT, the capital and the capital charge, EVA, then the claims listed at",
  "the end of this instruction, then the principles. Say only those claims. Never decide value",
  "by comparing the shown ROIC with W or say the return equals the cost rate; never call a",
  "positive net profit a loss; never say a positive EVA means one should invest or raise pay,",
  "that W is a statutory or uniform rate, that more R&D raises EVA, or that residual income and",
  "EVA are one measure; never discuss optimal capital structure, the share price, market value",
  "or valuation. Do not discuss posting. Figures are decimal strings.",
  economicValueAddedPrinciple("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function economicValueAddedClaimsInstruction({
  input,
  result,
}: Pick<EconomicValueAddedContext, "input" | "result">): string {
  const text = economicValueAddedClaimText(
    "en",
    result.claims,
    economicValueAddedClaimFigures(result, input),
  );
  const said = [text.value, text.profit, text.combined, text.roic].filter(Boolean);
  return `Claims allowed for this result: ${said.join(" ")}`;
}

/** FAMA-57 (D1213): the registry entry; one row; there is no refusal, only field problems. */
export const economicValueAddedScope = {
  accepts: acceptsEconomicValueAdded,
  read: readEconomicValueAddedContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "economicValueAdded" ? economicValueAddedClaimsInstruction(context) : "",
};
