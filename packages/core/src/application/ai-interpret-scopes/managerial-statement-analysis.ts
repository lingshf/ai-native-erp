import {
  calculateManagerialStatementAnalysis,
  type ManagerialStatementAnalysisContextResult,
  type ManagerialStatementAnalysisInput,
  type ManagerialStatementAnalysisInvalid,
  managerialStatementAnalysisClaimFigures,
  managerialStatementAnalysisClaimText,
  managerialStatementAnalysisContextResult,
  managerialStatementAnalysisInputSchema,
  managerialStatementAnalysisMethodText,
  managerialStatementAnalysisTeaching,
} from "../managerial-statement-analysis.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-89 `managerialStatementAnalysis` (D1337): the only keys sent for this scope. The request's
 * input as it passed the strict schema and the whitelisted result the server recomputes from it
 * with the page's own function, its `claims` included; or the whole-set rule it breaks, which is
 * refused before the model is asked (as MA-40's).
 */
export interface ManagerialStatementAnalysisContext {
  readonly scope: "managerialStatementAnalysis";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: ManagerialStatementAnalysisInput;
  readonly result: ManagerialStatementAnalysisContextResult | ManagerialStatementAnalysisInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function managerialStatementAnalysisInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "managerialStatementAnalysis") return undefined;
  const parsed = managerialStatementAnalysisInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the ten inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsManagerialStatementAnalysis(request: AiInterpretRequest): boolean {
  return managerialStatementAnalysisInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1337). */
export async function readManagerialStatementAnalysisContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<ManagerialStatementAnalysisContext> {
  const input = managerialStatementAnalysisInputOf(request);
  const calculated = input ? calculateManagerialStatementAnalysis(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("managerialStatementAnalysis scope expected");
  return {
    scope: "managerialStatementAnalysis",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid"
        ? calculated
        : managerialStatementAnalysisContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function managerialStatementAnalysisRefusal(context: AiInterpretContext) {
  if (context.scope !== "managerialStatementAnalysis" || !("status" in context.result))
    return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `managerialStatementAnalysisClaimsInstruction` the claims this result allows.
 */
export const managerialStatementAnalysisInstructions = [
  "Interpret MA-41's managerial statement analysis in `context.result` for a manager, in plain",
  "text only. `input` holds two years' year-end managerial statement figures, prior and current:",
  "revenue, after-tax operating profit (NOPAT), after-tax interest, net operating assets (NOA)",
  "and net debt; equity = NOA − net debt and net profit = NOPAT − interest. For each of",
  "`result.prior` and `result.current`: `operatingMargin` = NOPAT ÷ revenue, `turnover` = revenue",
  "÷ NOA, `returnOnNetOperatingAssets` (RNOA) = NOPAT ÷ NOA, `interestRate` = interest ÷ net",
  "debt, `spread` = RNOA − interestRate, `leverage` = net debt ÷ equity, `leverageContribution` =",
  "spread × leverage and `returnOnEquity` = RNOA + leverageContribution = net profit ÷ equity;",
  "rates are percentages, turnover and leverage are multiples. Chain substitution swaps RNOA,",
  "then the interest rate, then leverage: `steps.afterOperating` and `steps.afterInterestRate`",
  "are ROE after the first and second swaps, and `effects` (operating, interestRate, leverage)",
  "are each swap's effect in percentage points, which sum exactly to `effects.total`, the change",
  "in ROE. Each is rounded on its own from exact values and the claims are judged on the exact",
  "values, so shown figures may differ by 0.01 and a shown 0.00 spread may still be positive.",
  "Answer in this order (D1337): the facts (the ten inputs); the method sentence and the claims",
  "listed at the end of this instruction; then the principles. Say only those claims. Never",
  "discuss journal entries, average balances or the traditional DuPont system, sustainable",
  "growth or valuation, never guarantee anything and never advise whether to borrow more or",
  "less. Do not discuss posting. Figures are decimal strings.",
  ...managerialStatementAnalysisTeaching("en"),
].join(" ");

/** The claims this result allows: the method, substitution and claim words, in order. */
export function managerialStatementAnalysisClaimsInstruction(
  input: ManagerialStatementAnalysisInput,
  result: ManagerialStatementAnalysisContextResult,
) {
  const figures = managerialStatementAnalysisClaimFigures(result, input);
  const text = [
    managerialStatementAnalysisMethodText("en", figures),
    ...managerialStatementAnalysisClaimText("en", result.claims, figures),
  ];
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-89 (D1337): the registry entry; one row; the whole-set rules are refused (as MA-40's). */
export const managerialStatementAnalysisScope = {
  accepts: acceptsManagerialStatementAnalysis,
  read: readManagerialStatementAnalysisContext,
  rows: () => 1,
  maxRows: 1,
  refusal: managerialStatementAnalysisRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "managerialStatementAnalysis" && !("status" in context.result)
      ? managerialStatementAnalysisClaimsInstruction(context.input, context.result)
      : "",
};
