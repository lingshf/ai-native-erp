import {
  type CostOfCapitalContextResult,
  type CostOfCapitalInput,
  calculateCostOfCapital,
  costOfCapitalClaimFigures,
  costOfCapitalClaimText,
  costOfCapitalContextResult,
  costOfCapitalInputSchema,
  costOfCapitalPrinciple,
} from "../cost-of-capital.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-56 `costOfCapital` (D1195 ④): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included.
 */
export interface CostOfCapitalContext {
  readonly scope: "costOfCapital";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: CostOfCapitalInput;
  readonly result: CostOfCapitalContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function costOfCapitalInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "costOfCapital") return undefined;
  const parsed = costOfCapitalInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the ten inputs, every field valid and Rm not below Rf. */
export function acceptsCostOfCapital(request: AiInterpretRequest): boolean {
  return costOfCapitalInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1195). */
export async function readCostOfCapitalContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<CostOfCapitalContext> {
  const input = costOfCapitalInputOf(request);
  const calculated = input ? calculateCostOfCapital(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("costOfCapital scope expected");
  return {
    scope: "costOfCapital",
    teaching: request.teaching,
    language: request.language,
    input,
    result: costOfCapitalContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `costOfCapitalClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const costOfCapitalInstructions = [
  "Interpret MA-23's weighted average cost of capital in `context.result` for an accountant, in",
  "plain text only. `input` holds percentages as the percent itself: the risk-free rate Rf,",
  "beta, the market return Rm, next period's expected dividend per share D1, the share price P0,",
  "the dividend growth rate g, the pre-tax cost of debt rd, the tax rate T and the market values",
  "of debt D and equity E. `equityCapm` = Rf + beta × (Rm − Rf) and `equityDdm` = D1 / P0 + g,",
  "`afterTaxDebt` = rd × (1 − T), each rounded once to 0.01; `debtWeight` is D / (D + E) shown",
  "(the equity weight is 100.00 minus it); each WACC uses the exact weights and is rounded once;",
  "`taxShield` is the exact debt weight × (rd − afterTaxDebt), rounded on its own. Answer in this",
  "order: the two estimates of the cost of equity, the after-tax cost of debt and the weights,",
  "the two WACCs, then the claims listed at the end of this instruction, then the principles. Say",
  "only those claims. Never derive the tax shield by subtracting two WACCs or by multiplying the",
  "shown debt weight; never recommend one estimate, call one more accurate, or say borrowing more",
  "lowers WACC; never say WACC is a discount rate for any project, call D1 the dividend already",
  "paid, or discuss optimal capital structure, leverage risk or the share price. Do not discuss",
  "posting. Figures are decimal strings.",
  costOfCapitalPrinciple("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function costOfCapitalClaimsInstruction({
  input,
  result,
}: Pick<CostOfCapitalContext, "input" | "result">): string {
  const text = costOfCapitalClaimText(
    "en",
    result.claims,
    costOfCapitalClaimFigures(result, input),
  );
  return `Claims allowed for this result: ${text.debt} ${text.equityGap}`;
}

/** FAMA-56 (D1195): the registry entry; one row; there is no refusal, only field problems. */
export const costOfCapitalScope = {
  accepts: acceptsCostOfCapital,
  read: readCostOfCapitalContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "costOfCapital" ? costOfCapitalClaimsInstruction(context) : "",
};
