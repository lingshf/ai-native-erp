import {
  calculateSubsequentEvents,
  type SubsequentEventsContextResult,
  type SubsequentEventsInput,
  subsequentEventsClaimFigures,
  subsequentEventsClaimText,
  subsequentEventsContextResult,
  subsequentEventsInputSchema,
  subsequentEventsTeaching,
} from "../subsequent-events.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-66 `subsequentEvents` (D1261): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included. With no whole-set rule there is nothing to refuse.
 */
export interface SubsequentEventsContext {
  readonly scope: "subsequentEvents";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: SubsequentEventsInput;
  readonly result: SubsequentEventsContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function subsequentEventsInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "subsequentEvents") return undefined;
  const parsed = subsequentEventsInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the five inputs, every field rule met. */
export function acceptsSubsequentEvents(request: AiInterpretRequest): boolean {
  return subsequentEventsInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1261). */
export async function readSubsequentEventsContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<SubsequentEventsContext> {
  const input = subsequentEventsInputOf(request);
  const calculated = input ? calculateSubsequentEvents(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("subsequentEvents scope expected");
  return {
    scope: "subsequentEvents",
    teaching: request.teaching,
    language: request.language,
    input,
    result: subsequentEventsContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `subsequentEventsClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const subsequentEventsInstructions = [
  "Interpret FA-34's event after the reporting period (CAS 29) in `context.result` for an",
  "accountant, in plain text only. A lawsuit pending at the reporting date had a provision",
  "`input.recognisedProvision` recognised; before the statements were authorised for issue a",
  "judgment set the settlement `input.settlement`. `input.conditionExisted` says whether the",
  "condition existed at the reporting date: if yes the event is adjusting and the reporting",
  "year's statements are adjusted through the prior-year profit and loss adjustment; if no it",
  "is non-adjusting and only disclosed in the notes. `taxRate` and `reserveRate` are",
  "percentages. `result.lossAdjustment` is the pre-tax loss change (positive means more loss);",
  "`taxExpenseReduction` the income tax expense change, `netProfitReduction` the net profit",
  "change, `surplusReserveReduction` the statutory surplus reserve change and",
  "`retainedEarningsReduction` the retained earnings change, all signed like the loss change",
  "and all zero for a non-adjusting event; amounts are yuan. Answer in this order (D1261): the",
  "facts (the provision, the settlement and the two rates); the claims listed at the end of",
  "this instruction; the tax, net profit, surplus reserve and retained earnings changes; then",
  "the principles. Say each amount once. Say only those claims. Never split the tax change",
  "between tax payable and deferred tax assets; never discuss the cash flow statement,",
  "periods before the reporting year, the amount or content of a non-adjusting disclosure, a",
  "judgment after the annual income tax filing, or dividends; always say the reporting year's",
  "statements, never the current year's. Do not discuss posting. Figures are decimal strings.",
  ...subsequentEventsTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function subsequentEventsClaimsInstruction(result: SubsequentEventsContextResult) {
  const text = subsequentEventsClaimText("en", result.claims, subsequentEventsClaimFigures(result));
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-66 (D1261): the registry entry; one row; nothing is refused. */
export const subsequentEventsScope = {
  accepts: acceptsSubsequentEvents,
  read: readSubsequentEventsContext,
  rows: () => 1,
  maxRows: 1,
  claims: (context: AiInterpretContext) =>
    context.scope === "subsequentEvents" ? subsequentEventsClaimsInstruction(context.result) : "",
};
