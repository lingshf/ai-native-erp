import {
  calculateFairValueInvestment,
  type FairValueInvestmentContextResult,
  type FairValueInvestmentInputs,
  fairValueInvestmentContextResult,
} from "@erp/core/contracts/fair-value-investment";
import { fairValueInvestmentInputSchema } from "@erp/core/contracts/fair-value-investment-schema";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-35 `fairValueInvestment` (D1068): the only keys sent for this scope. The request's inputs as
 * they passed the strict schema and the result the server recomputes from them with the page's own
 * function: rows 1, 2 and m of the fair-value table and both columns' seven figures. No company
 * name or code, balance, voucher, ledger, sample id, full table or journal entry.
 */
export interface FairValueInvestmentContext {
  readonly scope: "fairValueInvestment";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: FairValueInvestmentInputs;
  readonly result: FairValueInvestmentContextResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function fairValueInvestmentInputsOf({
  scope,
}: AiInterpretRequest): FairValueInvestmentInputs | undefined {
  if (scope.kind !== "fairValueInvestment") return undefined;
  const parsed = fairValueInvestmentInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; any such set calculates, so nothing else is refused. */
export function acceptsFairValueInvestment(input: AiInterpretRequest): boolean {
  return fairValueInvestmentInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readFairValueInvestmentContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<FairValueInvestmentContext> {
  const inputs = fairValueInvestmentInputsOf(input);
  const calculated = inputs && calculateFairValueInvestment(inputs);
  if (!inputs || !calculated || "status" in calculated)
    throw new TypeError("fairValueInvestment scope expected");
  return {
    scope: "fairValueInvestment",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: fairValueInvestmentContextResult(calculated),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D1068): no valuation, impairment, debt instruments or posting.
 */
export const fairValueInvestmentInstructions = [
  "Interpret one equity investment classified two ways in `context.result` for a financial",
  "accountant, in plain text only. `fvtpl` is at fair value through profit or loss: transaction",
  "costs (`transactionCostExpense`) reduce investment income (when it is 0.00 say there are none",
  "and both columns start at the same amount), each fair-value change is booked in",
  "profit or loss and `disposalGain` is investment income. `fvoci` is an equity instrument",
  "designated at fair value through other comprehensive income: transaction costs are part of",
  "`initialAmount`, changes go to other comprehensive income and on sale both `disposalDifference`",
  "and `ociTransferred` go to retained earnings, never to profit or loss. Any dividends",
  "(`dividendIncome`) are investment income in both columns; when it is 0.00 say there are none",
  "and that FVOCI's `profitOrLoss` has nothing in it. Walk through `excerpt` of `fairValueRows`",
  "periods. Quote each column's",
  "`profitOrLoss` and `profitOrLossDifference`, which equals `fvoci.retainedEarnings`; say that",
  "amount is `disposalDifference` plus `ociTransferred` and call only `ociTransferred` the OCI",
  "transferred. Never multiply or subtract shown values. Do not value the shares or judge",
  "impairment, debt instruments or posting. Amounts are decimal strings.",
].join(" ");

/** FAMA-35 (D1068): the registry entry; one row; a valid set always calculates. */
export const fairValueInvestmentScope = {
  accepts: acceptsFairValueInvestment,
  read: readFairValueInvestmentContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
};
