import {
  calculateProfitAppropriation,
  type ProfitAppropriationAnswerClaims,
  type ProfitAppropriationClaims,
  profitAppropriationAnswerClaims,
  profitAppropriationClaims,
  profitAppropriationInputSchema,
  type ProfitAppropriationInputs,
  type ProfitAppropriationResult,
} from "@erp/core/contracts/profit-appropriation";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-25 `profitAppropriation` (D994): the only keys sent for this scope. The request's eight
 * inputs as they passed the strict schema and the result the server recomputes from them with the
 * page's own function; no company name, account code, voucher or ledger balance. A result sent by
 * the page fails the schema.
 */
export interface ProfitAppropriationContext {
  readonly scope: "profitAppropriation";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: ProfitAppropriationInputs;
  readonly result: ProfitAppropriationResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function profitAppropriationInputsOf({
  scope,
}: AiInterpretRequest): ProfitAppropriationInputs | undefined {
  if (scope.kind !== "profitAppropriation") return undefined;
  const parsed = profitAppropriationInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; the dividend rule is refused with a 200 `invalid` (D912). */
export function acceptsProfitAppropriation(input: AiInterpretRequest): boolean {
  return profitAppropriationInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readProfitAppropriationContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<ProfitAppropriationContext> {
  const inputs = profitAppropriationInputsOf(input);
  if (!inputs) throw new TypeError("profitAppropriation scope expected");
  return {
    scope: "profitAppropriation",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateProfitAppropriation(inputs),
  };
}

/** The dividend problem the model must not be asked about; undefined when there is a result. */
export function profitAppropriationRefusal(context: AiInterpretContext) {
  if (context.scope !== "profitAppropriation" || context.result.status !== "invalid")
    return undefined;
  return context.result.issues.map(({ field, code }) => ({ path: [field], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, `profitAppropriationClaimsInstruction` the losses this result shows (D1145 ③) and
 * `profitAppropriationReservesInstruction` the reserves it draws (D1152). It
 * states only what the calculation shows (D994): no tax, legal or dividend advice beyond these
 * figures.
 */
export const profitAppropriationInstructions = [
  "Interpret the profit appropriation in `context.result` for a financial accountant, in plain",
  "text only. Follow the order: the `appropriationBase`; the reserves as the claims at the end of",
  "this instruction allow; the `availableToInvestors`, the `dividends` and the `endingRetained`.",
  "If `statutoryCapped` is true, say the statutory reserve has reached its cap (`statutoryRoom`).",
  "If `discretionaryLimited` is true, say the discretionary reserve is limited to what the",
  "statutory reserve left of the base. Say only the claims listed at the end of this instruction",
  "about losses made good or not yet made good and the reserves drawn. The rates are the user's",
  "inputs; the 10% and 50% of Chinese company law are only a default reference and US GAAP has",
  "no statutory reserve. Draw no conclusion the figures do not show. Amounts are decimal strings.",
].join(" ");

/**
 * The loss claims and the cap exactly reached (AUDIT-10) this result allows, each from one field
 * of `profitAppropriationClaims`.
 */
export function profitAppropriationClaimsInstruction(claims: ProfitAppropriationClaims): string {
  const recovered = claims.lossRecovered
    ? "First say that `lossRecovered` makes good a loss brought forward and the rest of the net profit is the `appropriationBase`."
    : "No loss brought forward is made good this year: do not say one is; start from the `appropriationBase`.";
  const unrecovered = claims.unrecoveredLoss
    ? " The negative `availableToInvestors` is a loss not yet made good, never an excess appropriation."
    : "";
  const reachesCap = claims.statutoryReachesCap
    ? " The `statutoryReserve` exactly fills the `statutoryRoom`: the statutory reserve reaches its cap this year, and need not be drawn in later years while it remains at the cap."
    : "";
  return `Claims allowed for this result: ${recovered}${unrecovered}${reachesCap}`;
}

/**
 * AUDIT-05 (D1152, FA10-2): which reserves this result draws, from `reservesDrawn` of
 * `profitAppropriationAnswerClaims`; an order is named only when both are drawn.
 */
export function profitAppropriationReservesInstruction({
  reservesDrawn,
}: Pick<ProfitAppropriationAnswerClaims, "reservesDrawn">): string {
  const sentences = {
    both: "The `statutoryReserve` is drawn first, then the `discretionaryReserve`: quote both in that order.",
    statutoryOnly:
      "Only the `statutoryReserve` is drawn: quote it and say no discretionary surplus reserve is drawn.",
    discretionaryOnly:
      "No statutory surplus reserve is drawn: say so, then quote the `discretionaryReserve`.",
    none: "No surplus reserve is drawn this year: say so, and do not describe an order of drawing reserves.",
  };
  return sentences[reservesDrawn];
}

/** FAMA-25 (D994): the registry entry; eight fixed fields, no rows; dividends too high refused. */
export const profitAppropriationScope = {
  accepts: acceptsProfitAppropriation,
  read: readProfitAppropriationContext,
  rows: () => 1,
  maxRows: 1,
  refusal: profitAppropriationRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "profitAppropriation" && context.result.status === "value"
      ? `${profitAppropriationClaimsInstruction(profitAppropriationClaims(context.result))} ${profitAppropriationReservesInstruction(profitAppropriationAnswerClaims(context.result))}`
      : "",
};
