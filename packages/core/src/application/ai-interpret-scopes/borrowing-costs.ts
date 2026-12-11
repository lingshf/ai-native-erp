import {
  type BorrowingCostsContextResult,
  type BorrowingCostsInput,
  borrowingCostsClaimText,
  borrowingCostsContextResult,
  borrowingCostsInputSchema,
  calculateBorrowingCosts,
} from "../borrowing-costs.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-50 `borrowingCosts` (D1149 ④): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included. The exact facts behind the claims never travel.
 */
export interface BorrowingCostsContext {
  readonly scope: "borrowingCosts";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: BorrowingCostsInput;
  readonly result: BorrowingCostsContextResult;
}

/** The input and its figures when the shape and every field pass, or undefined. */
function borrowingCostsOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "borrowingCosts") return undefined;
  const parsed = borrowingCostsInputSchema.safeParse(scope.input);
  if (!parsed.success) return undefined;
  const calculated = calculateBorrowingCosts(parsed.data);
  return calculated.status === "calculated" ? { input: parsed.data, calculated } : undefined;
}

/** Exactly the inputs, 0–3 general rows and 1–5 expenditures, every field valid. */
export function acceptsBorrowingCosts(request: AiInterpretRequest): boolean {
  return borrowingCostsOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readBorrowingCostsContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<BorrowingCostsContext> {
  const found = borrowingCostsOf(request);
  if (!found) throw new TypeError("borrowingCosts scope expected");
  return {
    scope: "borrowingCosts",
    teaching: request.teaching,
    language: request.language,
    input: found.input,
    result: borrowingCostsContextResult(found.calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `borrowingCostsClaimsInstruction` the claims this result allows (rules 23 and 27).
 */
export const borrowingCostsInstructions = [
  "Interpret FA-25's borrowing costs capitalisation in `context.result` for an accountant, in",
  "plain text only. One financial year in months; expenditure is paid at the start of its month;",
  "the specific and general borrowings are held all year. `capitalisedMonths` is k, the months",
  "from `input.start` to `input.end` less any suspended. `specificInterest` is the specific",
  "borrowing's interest for the year; `idleIncome` the income on its idle funds in the",
  "capitalised months; `specificCapitalised` the capitalisation period's interest less that",
  "income and `specificExpensed` the interest outside it. `capitalisationRate` is the general",
  "borrowings' weighted average rate in percent (null without general borrowing),",
  "`weightedExcess` the monthly weighted average of expenditure above the specific borrowing,",
  "and `generalCapitalised` their product, at most `generalInterest`. The totals add the shown",
  "figures. Answer in this order: the capitalisation period and any suspension, then the",
  "specific borrowing (interest, idle income, capitalised and expensed), then the general",
  "borrowings (rate, weighted excess, capitalised and the cap), then the totals. Say only the",
  "claims listed at the end of this instruction about suspension, idle funds, the specific",
  "interest's allocation and the general cap. Never say interest in suspended months is",
  "capitalised, a normal interruption of over three months suspends, idle income reduces the",
  "general borrowings' amount, the capitalisation rate uses year-end balances, general",
  "capitalisation may exceed the actual interest, or specific capitalisation includes interest",
  "outside the period. Do not discuss exchange differences, ancillary costs or posting. Amounts",
  "are decimal strings.",
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function borrowingCostsClaimsInstruction(result: BorrowingCostsContextResult): string {
  const text = borrowingCostsClaimText("en", result.claims, result);
  const allowed = [...text.period, ...text.specific, ...text.general].filter(Boolean);
  return `Claims allowed for this result: ${allowed.join(" ")}`;
}

/** FAMA-50 (D1149): the registry entry; one row; there is no refusal, only field problems. */
export const borrowingCostsScope = {
  accepts: acceptsBorrowingCosts,
  read: readBorrowingCostsContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "borrowingCosts" ? borrowingCostsClaimsInstruction(context.result) : "",
};
