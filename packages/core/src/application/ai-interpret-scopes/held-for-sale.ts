import {
  calculateHeldForSale,
  type HeldForSaleContextResult,
  type HeldForSaleInput,
  type HeldForSaleInvalid,
  heldForSaleClaimFigures,
  heldForSaleClaimText,
  heldForSaleContextResult,
  heldForSaleInputSchema,
  heldForSalePrinciple,
} from "../held-for-sale.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-64 `heldForSale` (D1256): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rules it breaks, which are
 * refused before the model is asked (as FA-31's).
 */
export interface HeldForSaleContext {
  readonly scope: "heldForSale";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: HeldForSaleInput;
  readonly result: HeldForSaleContextResult | HeldForSaleInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function heldForSaleInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "heldForSale") return undefined;
  const parsed = heldForSaleInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the seven inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsHeldForSale(request: AiInterpretRequest): boolean {
  return heldForSaleInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1256). */
export async function readHeldForSaleContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<HeldForSaleContext> {
  const input = heldForSaleInputOf(request);
  const calculated = input ? calculateHeldForSale(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("heldForSale scope expected");
  return {
    scope: "heldForSale",
    teaching: request.teaching,
    language: request.language,
    input,
    result: calculated.status === "invalid" ? calculated : heldForSaleContextResult(calculated),
  };
}

/** The whole-set rules' issues, which the model must not be asked about; undefined otherwise. */
export function heldForSaleRefusal(context: AiInterpretContext) {
  if (context.scope !== "heldForSale" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `heldForSaleClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const heldForSaleInstructions = [
  "Interpret FA-33's non-current asset held for sale (CAS 42) in `context.result` for an",
  "accountant, in plain text only. One single asset, such as a machine, is classified as held",
  "for sale and remeasured at the first reporting date after. `input.cost`,",
  "`accumulatedDepreciation` and `priorImpairment` give its carrying amount before",
  "classification, `result.bookValue`; `classificationFairValue` less",
  "`classificationCostsToSell` is `result.classificationNet`; `closingFairValue` less",
  "`closingCostsToSell` is `result.closingNet`; all in yuan. `classificationImpairment` writes",
  "the lower of the two down at classification, giving `carryingAmountAfterClassification`; at",
  "the reporting date `closingImpairment` writes it down further, or `reversal` reverses within",
  "the impairment since classification and `unrecognisedIncrease` is the rest of the increase;",
  "`closingCarryingAmount` is the result and `impairmentAllowance` the allowance's closing",
  "balance. Answer in this order (D1256): the facts (the three amounts and the book value; the",
  "two classification amounts and their net; the two reporting-date amounts and their net); the",
  "classification claim listed at the end of this instruction and the carrying amount after",
  "classification; the reporting-date claim and the closing carrying amount; the allowance's",
  "closing balance; then the principles. Say each amount once. Say only those claims. Never",
  "mention disposal groups or discontinued operations, a sale or its gain or loss, ceasing to be",
  "held for sale, depreciation or amortisation while held for sale, reversing the impairment",
  "recognised before classification, or deferred tax; never say a reversal is limited by the",
  "original cost. Do not discuss posting. Figures are decimal strings.",
  ...heldForSalePrinciple("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function heldForSaleClaimsInstruction(result: HeldForSaleContextResult) {
  const text = heldForSaleClaimText("en", result.claims, heldForSaleClaimFigures(result));
  return `Claims allowed for this result: ${text.classification} ${text.remeasurement}`;
}

/** FAMA-64 (D1256): the registry entry; one row; the whole-set rules are refused (as FA-31's). */
export const heldForSaleScope = {
  accepts: acceptsHeldForSale,
  read: readHeldForSaleContext,
  rows: () => 1,
  maxRows: 1,
  refusal: heldForSaleRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "heldForSale" && !("status" in context.result)
      ? heldForSaleClaimsInstruction(context.result)
      : "",
};
