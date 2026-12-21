import {
  calculateLeaseOrBuy,
  type LeaseOrBuyContextResult,
  type LeaseOrBuyInput,
  type LeaseOrBuyInvalid,
  leaseOrBuyClaimFigures,
  leaseOrBuyClaimText,
  leaseOrBuyContextResult,
  leaseOrBuyFieldText,
  leaseOrBuyInputSchema,
  leaseOrBuyTeaching,
} from "../lease-or-buy.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-77 `leaseOrBuy` (D1311): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as FA-38's).
 */
export interface LeaseOrBuyContext {
  readonly scope: "leaseOrBuy";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: LeaseOrBuyInput;
  readonly result: LeaseOrBuyContextResult | LeaseOrBuyInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function leaseOrBuyInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "leaseOrBuy") return undefined;
  const parsed = leaseOrBuyInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the eight inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsLeaseOrBuy(request: AiInterpretRequest): boolean {
  return leaseOrBuyInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1311). */
export async function readLeaseOrBuyContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<LeaseOrBuyContext> {
  const input = leaseOrBuyInputOf(request);
  const calculated = input ? calculateLeaseOrBuy(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("leaseOrBuy scope expected");
  return {
    scope: "leaseOrBuy",
    teaching: request.teaching,
    language: request.language,
    input,
    result: calculated.status === "invalid" ? calculated : leaseOrBuyContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function leaseOrBuyRefusal(context: AiInterpretContext) {
  if (context.scope !== "leaseOrBuy" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `leaseOrBuyClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const leaseOrBuyInstructions = [
  "Interpret MA-34's lease-or-buy decision in `context.result` for an accountant, from the",
  "lessee's side, in plain text only. `input.purchaseCost` is the equipment's cost, `taxLife` the",
  "tax depreciation life and `leaseTerm` the lease term in whole years, `annualRent` the rent paid",
  "at each year end, `residualProceeds` the residual sold at the lease end, `taxRate` the income",
  "tax rate, `borrowingRate` the pre-tax borrowing rate and `residualRate` the residual discount",
  "rate, all three rates percentages. `result.afterTaxBorrowingRate` is the borrowing rate after",
  "tax (percent), `annuityFactor` its annuity factor for the lease term and `discountFactor` the",
  "residual rate's discount factor for the term, both to four places. `annualDepreciation` is the",
  "straight-line depreciation (no tax residual), `depreciationTaxShield` its tax saving,",
  "`pvTaxShields` that saving times the annuity factor, `bookValueAtEnd` the book value at the",
  "lease end, `disposalGain` the residual proceeds less that book value, `gainTax` the tax on it",
  "(negative saves tax), `afterTaxResidual` the proceeds less that tax, `pvResidual` it times the",
  "discount factor, `netCostOfBuying` the cost less both present values, `afterTaxRent` the rent",
  "after tax, `pvAfterTaxRent` it times the annuity factor and `netAdvantageOfLeasing` the net",
  "cost of buying less that present value. Amounts are yuan. Answer in this order (D1311): the",
  "facts (the eight inputs); the claims listed at the end of this instruction; then the",
  "principles. Say each amount once. Say only those claims. Never discuss finance or operating",
  "lease classification, a right-of-use asset or a lease liability; never give business advice",
  "beyond whether leasing is better than buying; never discuss whether the rent includes VAT,",
  "accelerated depreciation or a tax residual value, or the lessor's return or implicit rate. Do",
  "not discuss posting or journal entries. Figures are decimal strings.",
  ...leaseOrBuyTeaching("en"),
].join(" ");

/** The claims this result allows: the claim and detail words for `result`, in the answer's order. */
export function leaseOrBuyClaimsInstruction(
  input: LeaseOrBuyInput,
  result: LeaseOrBuyContextResult,
) {
  const residualProceeds = leaseOrBuyFieldText("residualProceeds", input.residualProceeds);
  const figures = leaseOrBuyClaimFigures(result, residualProceeds);
  const text = leaseOrBuyClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-77 (D1311): the registry entry; one row; the whole-set rule is refused (as FA-38's). */
export const leaseOrBuyScope = {
  accepts: acceptsLeaseOrBuy,
  read: readLeaseOrBuyContext,
  rows: () => 1,
  maxRows: 1,
  refusal: leaseOrBuyRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "leaseOrBuy" && !("status" in context.result)
      ? leaseOrBuyClaimsInstruction(context.input, context.result)
      : "",
};
