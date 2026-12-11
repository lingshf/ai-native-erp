import {
  type CashBudgetAnswerClaims,
  type CashBudgetClaims,
  type CashBudgetContextResult,
  cashBudgetAnswerClaims,
  cashBudgetClaims,
} from "../cash-budget.ts";
import {
  calculateCashBudget,
  type CashBudgetFigures,
  type CashBudgetInput,
} from "@erp/core/contracts/cash-budget";
import { cashBudgetInputSchema } from "@erp/core/contracts/cash-budget-schema";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-47 `cashBudget` (D1136 ④): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the result the server recomputes from it with the page's own
 * function. No company name or code, balance, voucher, ledger or sample id.
 */
export interface CashBudgetContext {
  readonly scope: "cashBudget";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: CashBudgetInput;
  readonly result: CashBudgetContextResult;
}

const contextResult = (figures: CashBudgetFigures): CashBudgetContextResult => ({
  quarters: figures.quarters,
  totals: figures.totals,
  closingReceivables: figures.closingReceivables,
  closingPayables: figures.closingPayables,
  outstanding: figures.outstanding,
  endingCash: figures.endingCash,
});

/** The input when the shape and every field pass, or undefined. */
function cashBudgetInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "cashBudget") return undefined;
  const parsed = cashBudgetInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Four quarters of every list, every field well-formed and in range. */
export function acceptsCashBudget(input: AiInterpretRequest): boolean {
  return cashBudgetInputOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readCashBudgetContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<CashBudgetContext> {
  const input = cashBudgetInputOf(request);
  const calculated = input && calculateCashBudget(input);
  if (!input || calculated?.status !== "ok") throw new TypeError("cashBudget scope expected");
  return {
    scope: "cashBudget",
    teaching: request.teaching,
    language: request.language,
    input,
    result: contextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `cashBudgetClaimsInstruction` the claims this result allows (S60 rule 23).
 */
export const cashBudgetInstructions = [
  "Interpret MA-19's quarterly cash budget in `context.result` for a management accountant, in",
  "plain text only. Quarters are 1 to 4. In each quarter `collections` less `disbursements`",
  "added to the opening cash gives `beforeFinancing`; `borrowed` is taken at the start of the",
  "quarter in multiples of `input.borrowUnit`; `repaid` is paid at the end, earliest loans",
  "first, each part in `repayments` with its own `interest` counted from the quarter it was",
  "borrowed to the quarter it is repaid, both included; `ending` is the cash after financing.",
  "Answer in this order: which quarter falls below `input.minimumCash` before financing and how",
  "much it borrows, then when loans are repaid, then `endingCash` and each",
  "loan in `outstanding`. Say only the claims listed at the end of this instruction about",
  "borrowing, repaying and loans owed at year end. A loan is first repaid in a later quarter",
  "than the one that borrows it; any interest accrued on a loan still owed stays out of cash until",
  "it is paid; credit sales bring in only `input.collectRate` of themselves in the quarter of",
  "sale; ending cash is a cash balance, not a profit figure. Do not discuss monthly budgets,",
  "long-term loans, compound interest or posting. Amounts are decimal strings.",
].join(" ");

const quarterList = (quarters: readonly number[]) => quarters.join(", ");

/** The repayment claim: with its interest only when the rate is not 0 (AUDIT-09, D1155). */
function repaidClaim(quarters: readonly number[], { interest }: CashBudgetAnswerClaims) {
  return interest === "charged"
    ? `Repays principal with its interest in quarters ${quarterList(quarters)}.`
    : `Repays principal in quarters ${quarterList(quarters)}; the interest rate is 0, so no interest is paid.`;
}

/** The year-end claim: accrued interest only when the rate is not 0 (AUDIT-09, D1155). */
function owedClaim({ interest }: CashBudgetAnswerClaims) {
  return interest === "charged"
    ? "Some principal is still owed at year end; its accrued interest is not yet paid and is not taken from cash."
    : "Some principal is still owed at year end; the interest rate is 0, so no interest accrues on it.";
}

/**
 * The claims this result allows, each from one field of `cashBudgetClaims` or
 * `cashBudgetAnswerClaims` and nothing else.
 */
export function cashBudgetClaimsInstruction(
  claims: CashBudgetClaims,
  answerClaims: CashBudgetAnswerClaims,
): string {
  const allowed = [
    claims.borrowedIn.length > 0 &&
      `Borrows in quarters ${quarterList(claims.borrowedIn)}, each below the minimum before financing.`,
    claims.repaidIn.length > 0 && repaidClaim(claims.repaidIn, answerClaims),
    claims.acrossLoans.length > 0 &&
      `Repays from more than one loan, earliest first, in quarters ${quarterList(claims.acrossLoans)}.`,
    claims.noBorrowing && "Nothing needs to be borrowed this year.",
    claims.allRepaid && "Every loan is repaid by year end.",
    claims.owedAtYearEnd && owedClaim(answerClaims),
  ].filter((claim): claim is string => typeof claim === "string");
  return `Claims allowed for this result: ${allowed.join(" ")}`;
}

/** FAMA-47 (D1136): the registry entry; one row; there is no refusal, only field problems. */
export const cashBudgetScope = {
  accepts: acceptsCashBudget,
  read: readCashBudgetContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "cashBudget"
      ? cashBudgetClaimsInstruction(
          cashBudgetClaims(context.result),
          cashBudgetAnswerClaims(context.input),
        )
      : "",
};
