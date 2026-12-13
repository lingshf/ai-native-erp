import {
  calculateInvestmentProperty,
  type InvestmentPropertyContextResult,
  type InvestmentPropertyInput,
  investmentPropertyClaimFigures,
  investmentPropertyClaimText,
  investmentPropertyContextResult,
  investmentPropertyForm,
  investmentPropertyInputSchema,
  investmentPropertyModeNote,
} from "../investment-property.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-54 `investmentProperty` (D1183 ④): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included. The year-by-year schedule never travels.
 */
export interface InvestmentPropertyContext {
  readonly scope: "investmentProperty";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: InvestmentPropertyInput;
  readonly result: InvestmentPropertyContextResult;
}

/** The input when it passes the strict schema (field rules and `years_exceed_life`), or undefined. */
function investmentPropertyInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "investmentProperty") return undefined;
  const parsed = investmentPropertyInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly `cost`, `residual`, `life` and `fairValues`, every field valid; only validates. */
export function acceptsInvestmentProperty(request: AiInterpretRequest): boolean {
  return investmentPropertyInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1183). */
export async function readInvestmentPropertyContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<InvestmentPropertyContext> {
  const input = investmentPropertyInputOf(request);
  const calculated = input ? calculateInvestmentProperty(investmentPropertyForm(input)) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("investmentProperty scope expected");
  return {
    scope: "investmentProperty",
    teaching: request.teaching,
    language: request.language,
    input,
    result: investmentPropertyContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `investmentPropertyClaimsInstruction` the claims this result allows (rules 23 and 27).
 */
export const investmentPropertyInstructions = [
  "Interpret FA-27's investment property in `context.result` for an accountant, in plain text",
  "only. `input` is the cost C, residual value R, useful life n in years and the fair value at",
  "the end of each compared year; `years` is m, the number of compared years. Cost model: the",
  "property depreciates C − R straight-line over n years by cumulative rounding to the cent.",
  "Fair value model: no depreciation; each year's change in fair value (the first from C) goes",
  "to profit or loss. `totals` holds the cost model's depreciation, the fair value changes and",
  "their sum, the difference (fair value model − cost model); `end` holds both carrying amounts",
  "at the end of year m. Answer in this order: the two models' basis, both carrying amounts at",
  "the end of year m, the totals, the cumulative comparison, then any fall in fair value. Say",
  "only the claims listed at the end of this instruction. Never say that either model gives the",
  "higher profit every year, that the fair value model also depreciates, that a fall needs an",
  "impairment, or that a year with a fall always has a lower profit than the cost model. Do not",
  "discuss income tax, impairment, ratios or posting. Amounts are decimal strings.",
  investmentPropertyModeNote("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function investmentPropertyClaimsInstruction({
  result,
}: Pick<InvestmentPropertyContext, "result">): string {
  const text = investmentPropertyClaimText(
    "en",
    result.claims,
    investmentPropertyClaimFigures(result),
  );
  const allowed = [text.cumulative, text.fvLoss].filter(Boolean);
  return `Claims allowed for this result: ${allowed.join(" ")}`;
}

/** FAMA-54 (D1183): the registry entry; one row; there is no refusal, only field problems. */
export const investmentPropertyScope = {
  accepts: acceptsInvestmentProperty,
  read: readInvestmentPropertyContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "investmentProperty" ? investmentPropertyClaimsInstruction(context) : "",
};
