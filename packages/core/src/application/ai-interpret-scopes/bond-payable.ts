import {
  type BondPayableContextResult,
  type BondPayableInputs,
  type BondPayableSide,
  bondPayableClaims,
  bondPayableContextResult,
  calculateBondPayable,
} from "@erp/core/contracts/bond-payable";
import { bondPayableInputSchema } from "@erp/core/contracts/bond-payable-schema";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-37 `bondPayable` (D1077): the only keys sent for this scope. The request's seven inputs as
 * they passed the strict schema (face value and proceeds among them) and the result the server
 * recomputes from them with the page's own function: the split, schedule rows 1, 2 and c, the
 * conversion and its entry. No company name or code, balance, voucher, ledger, sample id, full
 * schedule, other entry or rate numerator.
 */
export interface BondPayableContext {
  readonly scope: "bondPayable";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: BondPayableInputs;
  readonly result: BondPayableContextResult;
}

/** The well-formed inputs converting within the periods, or undefined; the route parsed them alike. */
function bondPayableInputsOf({ scope }: AiInterpretRequest): BondPayableInputs | undefined {
  if (scope.kind !== "bondPayable") return undefined;
  const parsed = bondPayableInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; a set that cannot be split or converted is still interpreted. */
export function acceptsBondPayable(input: AiInterpretRequest): boolean {
  return bondPayableInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readBondPayableContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<BondPayableContext> {
  const inputs = bondPayableInputsOf(input);
  const calculated = inputs && calculateBondPayable(inputs);
  if (!inputs || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("bondPayable scope expected");
  return {
    scope: "bondPayable",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: bondPayableContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `bondPayableClaimsInstruction` the equity sign and the adjustments' sides (D1145). It
 * states only what the calculation shows (D1077): no issue costs, partial conversion, redemption
 * or posting.
 */
export const bondPayableInstructions = [
  "Interpret a convertible bond from the issuer's side in `context.result` for a financial",
  "accountant, in plain text only. When `status` is `invalid` and `reason` is",
  "`equity_not_positive`, say why only as listed at the end of this instruction. For",
  "`share_capital_exceeds` say the share capital exceeds the carrying amount plus the equity",
  "component. Otherwise explain that",
  "`liabilityComponent` discounts the coupons and face at `marketRatePercent`, the rate of a similar",
  "bond without the conversion right, and the proceeds less it are `equityComponent`; interest",
  "expense is the exact opening amortised cost times the market rate, not the coupon; name its",
  "side only as listed at the end of this instruction. Each amortised cost is rounded",
  "to the cent, so a row's `interestExpense` is its rounded `closing` minus `opening` plus `coupon`;",
  "never derive it as the shown `opening` times the rate. Quote only rows in `scheduleExcerpt`; it",
  "holds rows 1, 2 and `conversionPeriod` of `scheduleRows`, so make no claim about every period.",
  "At conversion the face, `interestAdjustmentAtConversion` and the equity component are carried",
  "out, `shareCapital` is credited and the rest is `capitalReserve`. Never multiply or subtract",
  "shown values. Do not discuss issue costs, partial conversion, redemption or posting. Amounts",
  "are decimal strings.",
].join(" ");

/** The issue side; only a side that exists is amortised (AUDIT-06, FA19-3). */
const issueSide: Record<BondPayableSide, string> = {
  debit:
    "The initial `interestAdjustment` is a debit. Each period's difference between the interest expense and the coupon amortises it.",
  credit:
    "The initial `interestAdjustment` is a credit: the liability is above the face. Each period's difference between the interest expense and the coupon amortises it.",
  none: "There is no initial interest adjustment: the liability equals the face. There is nothing to amortise.",
};
const conversionSide: Record<BondPayableSide, string> = {
  debit: "At conversion the remaining `interestAdjustmentAtConversion` is credited out.",
  credit: "At conversion the remaining `interestAdjustmentAtConversion` is debited out.",
  // 0 at conversion: either there never was one or it is amortised; say only what remains.
  none: "At conversion no interest adjustment remains.",
};
const refusedEquity = {
  zero: "There is no equity component: say it is like an ordinary bond without the conversion right.",
  negative:
    "Say the proceeds are below `liabilityComponent`, the split fails, and ask to check the market rate, coupon rate, periods and proceeds, without calling it an ordinary bond.",
} as const;

/** The claims a result allows, from `bondPayableClaims` alone; none for too much share capital. */
function allowedClaims(result: BondPayableContextResult): string {
  if (result.status === "ok") {
    const claims = bondPayableClaims(result);
    return `${issueSide[claims.interestAdjustment]} ${conversionSide[claims.interestAdjustmentAtConversion]}`;
  }
  const { equity } = bondPayableClaims(result);
  return result.reason === "equity_not_positive" && equity !== "positive"
    ? refusedEquity[equity]
    : "";
}

/** The equity and side claims this result allows, or nothing to add. */
export function bondPayableClaimsInstruction(result: BondPayableContextResult): string {
  const allowed = allowedClaims(result);
  return allowed && `Claims allowed for this result: ${allowed}`;
}

/** FAMA-37 (D1077): the registry entry; one row; a whole-set refusal is interpreted, not refused. */
export const bondPayableScope = {
  accepts: acceptsBondPayable,
  read: readBondPayableContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "bondPayable" ? bondPayableClaimsInstruction(context.result) : "",
};
