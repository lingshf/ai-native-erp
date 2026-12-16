import {
  calculateFxStatementTranslation,
  type FxStatementTranslationContextResult,
  type FxStatementTranslationInput,
  fxStatementTranslationClaimText,
  fxStatementTranslationClosingText,
  fxStatementTranslationContextResult,
  fxStatementTranslationInputSchema,
  fxStatementTranslationNetProfitText,
  fxStatementTranslationPrinciple,
} from "../fx-statement-translation.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-63 `fxStatementTranslation` (D1251): the only keys sent for this scope. The request's
 * input as it passed the strict schema and the whitelisted result the server recomputes from it
 * with the page's own function, its `claims` included. There is no whole-set rule to refuse.
 */
export interface FxStatementTranslationContext {
  readonly scope: "fxStatementTranslation";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: FxStatementTranslationInput;
  readonly result: FxStatementTranslationContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function fxStatementTranslationInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "fxStatementTranslation") return undefined;
  const parsed = fxStatementTranslationInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the nine inputs, every field rule met. */
export function acceptsFxStatementTranslation(request: AiInterpretRequest): boolean {
  return fxStatementTranslationInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1251). */
export async function readFxStatementTranslationContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<FxStatementTranslationContext> {
  const input = fxStatementTranslationInputOf(request);
  const calculated = input ? calculateFxStatementTranslation(input) : undefined;
  if (!input || !calculated || calculated.status !== "calculated")
    throw new TypeError("fxStatementTranslation scope expected");
  return {
    scope: "fxStatementTranslation",
    teaching: request.teaching,
    language: request.language,
    input,
    result: fxStatementTranslationContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `fxStatementTranslationClaimsInstruction` the claim this result allows (rules 23, 27).
 */
export const fxStatementTranslationInstructions = [
  "Interpret FA-32's foreign-currency statement translation (CAS 19, article 12) in",
  "`context.result` for an accountant, in plain text only. One wholly owned foreign subsidiary's",
  "summary statement is translated into yuan for one year end. `input.totalAssets` A,",
  "`totalLiabilities` L, `paidInCapital` K and `netProfit` NP (negative is a net loss) are in the",
  "foreign currency; `openingRetainedEarnings` and `openingTranslationDifference` are last year's",
  "translated yuan balances; `closingRate`, `capitalRate` and `averageRate` are yuan per unit.",
  "`result.assets` and `liabilities` are A and L at the closing rate, `paidInCapital` K at its",
  "historical rate, `netProfit` NP at the average rate, each rounded once to the cent;",
  "`closingRetainedEarnings` is the opening one plus the translated net profit;",
  "`closingTranslationDifference` is the balancing figure and `translationDifference` this",
  "year's change in it. Answer in this order (D1251): the facts (A, L, K, the net profit or net",
  "loss, the two opening balances, the three rates); the translated lines; the claim listed at",
  "the end of this instruction, then the closing balance and that the statement balances; then",
  "the principles. Say each amount once. Say only that claim. Never say the difference is an",
  "exchange gain or loss, goes to finance costs or to profit or loss; never mention",
  "non-controlling interests, disposal of the foreign operation, hyperinflation, appropriations",
  "or dividends, several currencies or comparative periods; never say a closing rate above the",
  "average rate gives a gain, nor that equal rates give no difference. Do not discuss posting.",
  "Figures are decimal strings.",
  fxStatementTranslationPrinciple("en"),
].join(" ");

/** The claim this result allows: the net profit's wording, the claim and the closing balance. */
export function fxStatementTranslationClaimsInstruction(
  input: FxStatementTranslationInput,
  result: FxStatementTranslationContextResult,
) {
  const said = [
    `Say the ${fxStatementTranslationNetProfitText("en", input.netProfit)}.`,
    fxStatementTranslationClaimText("en", result.claims, result.translationDifference),
    fxStatementTranslationClosingText("en", result.closingTranslationDifference),
  ].join(" ");
  return `Claims allowed for this result: ${said}`;
}

/** FAMA-63 (D1251): the registry entry; one row; nothing is refused after the schema. */
export const fxStatementTranslationScope = {
  accepts: acceptsFxStatementTranslation,
  read: readFxStatementTranslationContext,
  rows: () => 1,
  maxRows: 1,
  claims: (context: AiInterpretContext) =>
    context.scope === "fxStatementTranslation"
      ? fxStatementTranslationClaimsInstruction(context.input, context.result)
      : "",
};
