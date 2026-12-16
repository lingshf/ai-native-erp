import {
  calculateFinancialLeverage,
  type FinancialLeverageContextResult,
  type FinancialLeverageInput,
  type FinancialLeverageInvalid,
  financialLeverageClaimFigures,
  financialLeverageClaimText,
  financialLeverageContextResult,
  financialLeverageInputSchema,
  financialLeveragePrinciple,
} from "../financial-leverage.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-65 `financialLeverage` (D1258): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as FA-33's).
 */
export interface FinancialLeverageContext {
  readonly scope: "financialLeverage";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: FinancialLeverageInput;
  readonly result: FinancialLeverageContextResult | FinancialLeverageInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function financialLeverageInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "financialLeverage") return undefined;
  const parsed = financialLeverageInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the eight inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsFinancialLeverage(request: AiInterpretRequest): boolean {
  return financialLeverageInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1258). */
export async function readFinancialLeverageContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<FinancialLeverageContext> {
  const input = financialLeverageInputOf(request);
  const calculated = input ? calculateFinancialLeverage(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("financialLeverage scope expected");
  return {
    scope: "financialLeverage",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : financialLeverageContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function financialLeverageRefusal(context: AiInterpretContext) {
  if (context.scope !== "financialLeverage" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `financialLeverageClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const financialLeverageInstructions = [
  "Interpret MA-27's financial leverage, total leverage and EPS indifference point in",
  "`context.result` for an accountant, in plain text only. `input.contributionMargin` less",
  "`fixedOperatingCost` is `result.ebit`, and `operatingLeverage` is the contribution margin",
  "over it. Plan A (`result.equityPlan`) issues `newShares` more shares and keeps",
  "`existingInterest`; plan B (`result.debtPlan`) keeps `existingShares` and adds",
  "`newInterest` to the interest. `preferredDividend` is after tax and is grossed up by",
  "1 − `taxRate` (a percentage) to a pre-tax amount. Each plan has its interest, shares, EPS,",
  "`financialLeverage` and `totalLeverage`; a null leverage is not applicable because EBIT does",
  "not exceed that plan's interest plus pre-tax preferred dividends. `indifferenceEbit` is the",
  "EBIT at which both plans give the same EPS, `indifferenceEps`. Amounts are yuan, EPS yuan per",
  "share. Answer in this order (D1258): the facts (EBIT and the operating leverage; each plan's",
  "interest, shares and EPS); the leverage claim listed at the end of this instruction; the",
  "indifference point and its EPS with the choice claim; then the principles. Say each figure",
  "once. Say only those claims. Never mention an optimal capital structure, firm value or the",
  "weighted average cost of capital; risk preferences or share prices; financial risk,",
  "bankruptcy or financial distress; the MM, trade-off or pecking-order theories; never compare",
  "the shown operating leverage times financial leverage with the shown total leverage; never",
  "say one of two equal shown figures is above or below the other; never say the tax rate moves",
  "the indifference point. Do not discuss posting. Figures are decimal strings.",
  ...financialLeveragePrinciple("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function financialLeverageClaimsInstruction(result: FinancialLeverageContextResult) {
  const text = financialLeverageClaimText(
    "en",
    result.claims,
    financialLeverageClaimFigures(result),
  );
  return `Claims allowed for this result: ${text.leverage} ${text.choice}`;
}

/** FAMA-65 (D1258): the registry entry; one row; the whole-set rule is refused (as FA-33's). */
export const financialLeverageScope = {
  accepts: acceptsFinancialLeverage,
  read: readFinancialLeverageContext,
  rows: () => 1,
  maxRows: 1,
  refusal: financialLeverageRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "financialLeverage" && !("status" in context.result)
      ? financialLeverageClaimsInstruction(context.result)
      : "",
};
