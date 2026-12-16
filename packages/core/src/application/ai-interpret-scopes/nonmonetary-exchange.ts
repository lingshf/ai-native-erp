import {
  calculateNonmonetaryExchange,
  type NonmonetaryExchangeContextResult,
  type NonmonetaryExchangeInput,
  type NonmonetaryExchangeInvalid,
  nonmonetaryExchangeClaimFigures,
  nonmonetaryExchangeClaimText,
  nonmonetaryExchangeContextResult,
  nonmonetaryExchangeInputSchema,
  nonmonetaryExchangePrinciple,
} from "../nonmonetary-exchange.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-62 `nonmonetaryExchange` (D1240): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included; or the whole-set rules it breaks, which are
 * refused before the model is asked (as FA-12's).
 */
export interface NonmonetaryExchangeContext {
  readonly scope: "nonmonetaryExchange";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: NonmonetaryExchangeInput;
  readonly result: NonmonetaryExchangeContextResult | NonmonetaryExchangeInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function nonmonetaryExchangeInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "nonmonetaryExchange") return undefined;
  const parsed = nonmonetaryExchangeInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the shown inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsNonmonetaryExchange(request: AiInterpretRequest): boolean {
  return nonmonetaryExchangeInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1240). */
export async function readNonmonetaryExchangeContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<NonmonetaryExchangeContext> {
  const input = nonmonetaryExchangeInputOf(request);
  const calculated = input ? calculateNonmonetaryExchange(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("nonmonetaryExchange scope expected");
  return {
    scope: "nonmonetaryExchange",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : nonmonetaryExchangeContextResult(calculated),
  };
}

/** The whole-set rules' issues, which the model must not be asked about; undefined otherwise. */
export function nonmonetaryExchangeRefusal(context: AiInterpretContext) {
  if (context.scope !== "nonmonetaryExchange" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `nonmonetaryExchangeClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const nonmonetaryExchangeInstructions = [
  "Interpret FA-31's non-monetary asset exchange (CAS 7, 2019) in `context.result` for an",
  "accountant, in plain text only. One fixed asset or intangible asset is given up for one asset",
  "from one counterparty. `input.carryingAmount` C and `fairValue` F are the asset given up's",
  "carrying amount and fair value, `bootDirection` says whether a `boot` is paid (P) or received",
  "(R), `fees` T are related taxes paid for the asset received, all in yuan; `fairValueBasis`",
  "`yes` means the exchange has commercial substance and a reliably measurable fair value.",
  "`result.bootRatio` is P ÷ (P + F) or R ÷ F, cut down to basis points and below 25%.",
  "`result.cost` and `gain` are the chosen basis's: at fair value F + P − R + T and F − C, at",
  "carrying amount C + P − R + T and nothing; `alternative` is the other basis's, null when its",
  "cost would not be positive. Answer in this order (D1240): C, F, the boot and T with the boot",
  "ratio, below 25% so this is a non-monetary asset exchange; the claims listed at the end of",
  "this instruction, in their order; then the principles. Say each amount once and do not",
  "restate the journal entry. Say only those claims; of the comparison say only its cost or that",
  "it does not apply, never what gain or loss it would recognise. Never say a gain goes to",
  "non-operating income or investment income, that a boot ratio of 25% or more is still a",
  "non-monetary exchange, that the carrying-amount basis recognises a gain or loss, or anything",
  "about VAT, output or input tax, exchanges of several assets, allocating the cost by fair",
  "value, or debt restructuring. Do not discuss posting. Figures are decimal strings.",
  nonmonetaryExchangePrinciple("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function nonmonetaryExchangeClaimsInstruction(result: NonmonetaryExchangeContextResult) {
  const text = nonmonetaryExchangeClaimText(
    "en",
    result.claims,
    nonmonetaryExchangeClaimFigures(result),
  );
  const said = [text.basis, text.gainLoss, text.alternative].filter(Boolean).join(" ");
  return `Claims allowed for this result: ${said}`;
}

/** FAMA-62 (D1240): the registry entry; one row; the whole-set rules are refused (as FA-12's). */
export const nonmonetaryExchangeScope = {
  accepts: acceptsNonmonetaryExchange,
  read: readNonmonetaryExchangeContext,
  rows: () => 1,
  maxRows: 1,
  refusal: nonmonetaryExchangeRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "nonmonetaryExchange" && !("status" in context.result)
      ? nonmonetaryExchangeClaimsInstruction(context.result)
      : "",
};
