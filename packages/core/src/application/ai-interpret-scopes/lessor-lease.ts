import {
  calculateLessorLease,
  type LessorLeaseContextResult,
  type LessorLeaseInput,
  type LessorLeaseInvalid,
  lessorLeaseClaimFigures,
  lessorLeaseClaimInputs,
  lessorLeaseClaimText,
  lessorLeaseContextResult,
  lessorLeaseDetailText,
  lessorLeaseInputSchema,
  lessorLeaseTeaching,
} from "../lessor-lease.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-75 `lessorLease` (D1309): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as MA-32's).
 */
export interface LessorLeaseContext {
  readonly scope: "lessorLease";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: LessorLeaseInput;
  readonly result: LessorLeaseContextResult | LessorLeaseInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function lessorLeaseInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "lessorLease") return undefined;
  const parsed = lessorLeaseInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the five inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsLessorLease(request: AiInterpretRequest): boolean {
  return lessorLeaseInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1309). */
export async function readLessorLeaseContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<LessorLeaseContext> {
  const input = lessorLeaseInputOf(request);
  const calculated = input ? calculateLessorLease(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("lessorLease scope expected");
  return {
    scope: "lessorLease",
    teaching: request.teaching,
    language: request.language,
    input,
    result: calculated.status === "invalid" ? calculated : lessorLeaseContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function lessorLeaseRefusal(context: AiInterpretContext) {
  if (context.scope !== "lessorLease" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `lessorLeaseClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const lessorLeaseInstructions = [
  "Interpret FA-38's lessor lease in `context.result` for an accountant, in plain text only.",
  "`input.rent` is the rent the lessor receives at each period end, `periods` the lease term in",
  "periods, `ratePercent` the interest rate implicit in the lease per period, `unguaranteedResidual`",
  "the unguaranteed residual value at the end of the term and `usefulLife` the asset's useful life",
  "in periods. `result.receiptsPresentValue` is the rents discounted at the implicit rate,",
  "`fairValue` the rents and the residual discounted together, `classification` finance or",
  "operating. For a finance lease `grossInvestment` is the rents plus the residual,",
  "`netInvestment` the fair value, `unearnedFinanceIncome` their difference and",
  "`firstPeriodInterest` the first period's finance income; for an operating lease they are null",
  "and `totalRentalIncome` is the rent over the term. Amounts are yuan. Answer in this order",
  "(D1309): the facts (the five inputs); the claims listed at the end of this instruction; then",
  "the principles. Say each amount once. Say only those claims. Never discuss the lessee's lease",
  "liability or right-of-use asset, transfer of ownership, bargain purchase options, specialised",
  "assets or other classification tests this page does not judge, depreciation, sale and",
  "leaseback, subleases or lease modifications, whether to lease or buy, or how well the business",
  "is run. Do not discuss posting. Figures are decimal strings.",
  ...lessorLeaseTeaching("en"),
].join(" ");

/** The claims this result allows: the claim and detail words for `result`, in the answer's order. */
export function lessorLeaseClaimsInstruction(
  input: LessorLeaseInput,
  result: LessorLeaseContextResult,
) {
  const figures = lessorLeaseClaimFigures(result, lessorLeaseClaimInputs(input));
  const text = [
    ...lessorLeaseClaimText("en", result.claims, figures),
    lessorLeaseDetailText("en", result.classification, figures),
  ];
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-75 (D1309): the registry entry; one row; the whole-set rule is refused (as MA-32's). */
export const lessorLeaseScope = {
  accepts: acceptsLessorLease,
  read: readLessorLeaseContext,
  rows: () => 1,
  maxRows: 1,
  refusal: lessorLeaseRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "lessorLease" && !("status" in context.result)
      ? lessorLeaseClaimsInstruction(context.input, context.result)
      : "",
};
