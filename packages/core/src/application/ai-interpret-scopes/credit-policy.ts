import {
  type CreditPolicyContextResult,
  type CreditPolicyInput,
  calculateCreditPolicy,
  creditPolicyClaimFigures,
  creditPolicyClaimText,
  creditPolicyContextResult,
  creditPolicyInputSchema,
  creditPolicyPrinciple,
} from "../credit-policy.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-60 `creditPolicy` (D1232 ④): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included.
 */
export interface CreditPolicyContext {
  readonly scope: "creditPolicy";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: CreditPolicyInput;
  readonly result: CreditPolicyContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function creditPolicyInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "creditPolicy") return undefined;
  const parsed = creditPolicyInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the fourteen inputs, every field valid. */
export function acceptsCreditPolicy(request: AiInterpretRequest): boolean {
  return creditPolicyInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1232). */
export async function readCreditPolicyContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<CreditPolicyContext> {
  const input = creditPolicyInputOf(request);
  const calculated = input ? calculateCreditPolicy(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("creditPolicy scope expected");
  return {
    scope: "creditPolicy",
    teaching: request.teaching,
    language: request.language,
    input,
    result: creditPolicyContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `creditPolicyClaimsInstruction` the claim this result allows (rules 23, 27).
 */
export const creditPolicyInstructions = [
  "Interpret MA-25's credit policy decision in `context.result` for an accountant, in plain text",
  "only. `input` holds the variable cost rate v and the capital cost rate k shared by both plans,",
  "then for the `current` and the `proposed` plan the annual credit sales S, the average",
  "collection period D in days, the bad debt rate b, the cash discount rate d, the share of sales",
  "taking the discount p and the collection cost C; amounts are yuan and rates the percent",
  "itself. Each column holds `contribution` = S × (1 − v), `interest` = S × D / 360 × v × k,",
  "`badDebts` = S × b and `discountCost` = S × d × p, each rounded once to 0.01, then",
  "`collectionCost` = C and the pre-tax profit `result`, exact; `delta` is proposed less current.",
  "Answer in this order: v and k; each plan's S, D and pre-tax profit; the two items whose delta",
  "is largest in size, signed; the pre-tax profit's delta and the claim listed at the end of this",
  "instruction; then the principles. Say only that claim. Never say that more sales alone justify",
  "looser credit, that the interest on receivables is interest actually paid, or that any rate is",
  "statutory; never conclude about inventory, payables, VAT or income tax. Do not discuss",
  "posting. Figures are decimal strings.",
  creditPolicyPrinciple("en"),
].join(" ");

/** The claim this result allows: the claim words for `result.claims`. */
export function creditPolicyClaimsInstruction({
  result,
}: Pick<CreditPolicyContext, "result">): string {
  const text = creditPolicyClaimText("en", result.claims, creditPolicyClaimFigures(result));
  return `Claims allowed for this result: ${text}`;
}

/** FAMA-60 (D1232): the registry entry; one row; there is no refusal, only field problems. */
export const creditPolicyScope = {
  accepts: acceptsCreditPolicy,
  read: readCreditPolicyContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "creditPolicy" ? creditPolicyClaimsInstruction(context) : "",
};
