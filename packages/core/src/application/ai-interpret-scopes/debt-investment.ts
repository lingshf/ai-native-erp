import {
  calculateDebtInvestment,
  type DebtInvestmentContextResult,
  type DebtInvestmentInputs,
  debtInvestmentContextResult,
} from "@erp/core/contracts/debt-investment";
import { debtInvestmentInputSchema } from "@erp/core/contracts/debt-investment-schema";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-33 `debtInvestment` (D1055): the only keys sent for this scope. The request's inputs as they
 * passed the strict schema and the result the server recomputes from them with the page's own
 * function: its schedule cut to row 1, row 2 and the last row, or the whole-set refusal of four keys. No
 * company name or code, account balance, voucher, ledger, sample id or the exact rate's numerator.
 */
export interface DebtInvestmentContext {
  readonly scope: "debtInvestment";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: DebtInvestmentInputs;
  readonly result: DebtInvestmentContextResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function debtInvestmentInputsOf({ scope }: AiInterpretRequest): DebtInvestmentInputs | undefined {
  if (scope.kind !== "debtInvestment") return undefined;
  const parsed = debtInvestmentInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; a set with no effective rate is still interpreted with a 200. */
export function acceptsDebtInvestment(input: AiInterpretRequest): boolean {
  return debtInvestmentInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readDebtInvestmentContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<DebtInvestmentContext> {
  const inputs = debtInvestmentInputsOf(input);
  const calculated = inputs && calculateDebtInvestment(inputs);
  if (!inputs || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("debtInvestment scope expected");
  return {
    scope: "debtInvestment",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: debtInvestmentContextResult(calculated),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D1055): no classification, impairment, fair value or posting.
 */
export const debtInvestmentInstructions = [
  "Interpret the debt investment at amortised cost in `context.result` for a financial accountant,",
  "in plain text only. When `status` is `invalid`, explain from `reason`, `initialAmount` and",
  "`undiscountedCashFlows` why no effective rate exists (`rate_below_zero`: the initial amount is",
  "above the undiscounted cash flows; `rate_above_limit`: it is below their present value at 100 %",
  "a period) and quote no schedule figures. Otherwise quote `initialAmount` as price plus",
  "transaction costs, `interestAdjustment` as that amount minus the face value (negative is a",
  "discount, positive a premium), and `effectiveRatePercent` as the exact rate shown to four",
  "places. Walk through `scheduleExcerpt`: it holds row 1, row 2 and the last row of",
  "`scheduleRows`, without repeats, so it has a single row when `scheduleRows` is 1. Each closing",
  "balance is the present value of the remaining cash flows rounded to the cent, interest income is",
  "closing minus opening plus coupon, so the last closing equals the face value with no balancing",
  "figure. Quote `totalInterestIncome` and the `entries` in order; when `couponCash` is 0.00 there",
  "is no coupon entry. Never multiply or subtract shown values. Do not judge classification,",
  "impairment, fair value or posting. Amounts are decimal strings.",
].join(" ");

/** FAMA-33 (D1055): the registry entry; one row; a whole-set refusal is interpreted, not refused. */
export const debtInvestmentScope = {
  accepts: acceptsDebtInvestment,
  read: readDebtInvestmentContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
};
