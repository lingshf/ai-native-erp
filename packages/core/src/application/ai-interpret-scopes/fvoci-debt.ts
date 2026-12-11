import {
  calculateFvociDebt,
  type FvociDebtContextResult,
  type FvociDebtInputs,
  fvociDebtContextResult,
} from "@erp/core/contracts/fvoci-debt";
import { fvociDebtInputSchema } from "@erp/core/contracts/fvoci-debt-schema";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-34 `fvociDebt` (D1059): the only keys sent for this scope. The request's inputs as they
 * passed the strict schema and the result the server recomputes from them with the page's own
 * function: periods 1, 2 and d of the schedule with the disposal and the entries, or FIN-1's
 * whole-set refusal of four keys. No company name or code, balance, voucher, ledger, sample id,
 * full schedule or the exact rate's numerator.
 */
export interface FvociDebtContext {
  readonly scope: "fvociDebt";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: FvociDebtInputs;
  readonly result: FvociDebtContextResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function fvociDebtInputsOf({ scope }: AiInterpretRequest): FvociDebtInputs | undefined {
  if (scope.kind !== "fvociDebt") return undefined;
  const parsed = fvociDebtInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; a set with no effective rate is still interpreted with a 200. */
export function acceptsFvociDebt(input: AiInterpretRequest): boolean {
  return fvociDebtInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readFvociDebtContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<FvociDebtContext> {
  const inputs = fvociDebtInputsOf(input);
  const calculated = inputs && calculateFvociDebt(inputs);
  if (!inputs || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("fvociDebt scope expected");
  return {
    scope: "fvociDebt",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: fvociDebtContextResult(calculated),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D1059): no valuation, impairment, equity instruments or posting.
 */
export const fvociDebtInstructions = [
  "Interpret the debt investment at fair value through other comprehensive income in",
  "`context.result` for a financial accountant, in plain text only. When `status` is `invalid`,",
  "explain from `reason`, `initialAmount` and `undiscountedCashFlows` why no effective rate exists",
  "and quote no schedule figures. Otherwise say interest income is the same as at amortised cost:",
  "`effectiveRatePercent` times the opening amortised cost, quoting `totalInterestIncome` for",
  "periods 1 to `scheduleRows`. Walk through `scheduleExcerpt`: `accumulatedOci` is `fairValue`",
  "minus `closing` amortised cost and `fairValueChange` is this period's accumulated amount minus",
  "the last one's, booked in other comprehensive income, not profit. The last row is the disposal",
  "period, revalued to the sale price before derecognition. From `disposal`, quote",
  "`carryingAmount` as the price and `totalGain` as price minus `amortisedCost`, independent of",
  "earlier fair values. When `ociReclassified` is 0.00, say: At disposal, the accumulated OCI",
  "balance is zero, so there is no reclassification entry; otherwise `ociReclassified` moves to",
  "investment income, and a negative amount reverses that entry. Quote the `entries` in order.",
  "Never multiply or subtract shown values. Do not value the",
  "bond or judge impairment, equity instruments or posting. Amounts are decimal strings.",
].join(" ");

/** FAMA-34 (D1059): the registry entry; one row; a whole-set refusal is interpreted, not refused. */
export const fvociDebtScope = {
  accepts: acceptsFvociDebt,
  read: readFvociDebtContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
};
