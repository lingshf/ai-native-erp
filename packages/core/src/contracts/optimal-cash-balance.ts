import {
  type OptimalCashBalanceFigures,
  type OptimalCashBalanceUnits,
  optimalCashBalanceFigures,
} from "./optimal-cash-balance-calc.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-61 (D1233): MA-26's optimal cash balance by the inventory (Baumol) model. A subpath export
// of its own (D814) holding the field rules and the pure calculation: the page calculates in the
// browser and the `optimalCashBalance` interpret scope recomputes on the server with the same
// code. The wire schema is optimal-cash-balance-schema.ts, the exact calculation -calc.ts and the
// claim gate -claims.ts.

/** The four inputs as typed, in Tab order; the rate is the percent itself (6.00 is 6%). */
export interface OptimalCashBalanceInput {
  readonly cashRequirement: string;
  readonly conversionCost: string;
  readonly opportunityRate: string;
  readonly currentBalance: string;
}
export type OptimalCashBalanceField = keyof OptimalCashBalanceInput;

export type OptimalCashBalanceFieldCode = "required" | "invalid" | "out_of_range";
export interface OptimalCashBalanceIssue {
  readonly path: readonly [OptimalCashBalanceField];
  readonly code: OptimalCashBalanceFieldCode;
}

const MAX_AMOUNT = 9_999_999_999_999n;
/** Each field's range in cents or 0.01 percent, in Tab order; none may be 0 (D1233 ②). */
const ranges: Readonly<Record<OptimalCashBalanceField, readonly [bigint, bigint]>> = {
  cashRequirement: [1n, MAX_AMOUNT],
  conversionCost: [1n, 9_999_999_999n],
  opportunityRate: [1n, 10_000n],
  currentBalance: [1n, MAX_AMOUNT],
};
export const optimalCashBalanceFields = Object.keys(ranges) as OptimalCashBalanceField[];

/** The one length rule: longer trimmed text is invalid on the page and in the schema alike. */
export const OPTIMAL_CASH_BALANCE_MAX_TEXT = 20;
/** Leading zeros are accepted; a sign parses so that −1 reads as out of range. */
const DECIMAL = /^-?\d+(?:\.\d{1,2})?$/u;

/** The text the page sends and both sides judge: the typed text without surrounding blanks. */
export const optimalCashBalanceText = (value: string) => value.trim();

/** One field: required, at most 20 characters and two decimals, within its range. */
function fieldIssue(
  field: OptimalCashBalanceField,
  value: string,
): OptimalCashBalanceFieldCode | undefined {
  const text = optimalCashBalanceText(value);
  if (text === "") return "required";
  if (text.length > OPTIMAL_CASH_BALANCE_MAX_TEXT || !DECIMAL.test(text)) return "invalid";
  const [low, high] = ranges[field];
  const units = hundredths(text);
  return units < low || units > high ? "out_of_range" : undefined;
}

/** Every field's problem in Tab order; there is no cross-field rule. */
export function optimalCashBalanceFieldIssues(
  input: OptimalCashBalanceInput,
): OptimalCashBalanceIssue[] {
  return optimalCashBalanceFields.flatMap((field): OptimalCashBalanceIssue[] => {
    const code = fieldIssue(field, input[field]);
    return code ? [{ path: [field], code }] : [];
  });
}

/** The input in cents and 0.01 percent; only for input without field issues. */
export function optimalCashBalanceUnits(input: OptimalCashBalanceInput): OptimalCashBalanceUnits {
  const entries = optimalCashBalanceFields.map(
    (field) => [field, hundredths(optimalCashBalanceText(input[field]))] as const,
  );
  return Object.fromEntries(entries) as Record<OptimalCashBalanceField, bigint>;
}

/** Some field is empty, malformed or out of range; nothing is shown. */
export interface OptimalCashBalanceFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly OptimalCashBalanceIssue[];
}
export type OptimalCashBalanceResult = OptimalCashBalanceFigures | OptimalCashBalanceFieldProblems;

/** MA-26's figures and claim, or the field problems. */
export function calculateOptimalCashBalance(
  input: OptimalCashBalanceInput,
): OptimalCashBalanceResult {
  const issues = optimalCashBalanceFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return optimalCashBalanceFigures(optimalCashBalanceUnits(input));
}

export {
  type OptimalCashBalanceColumn,
  type OptimalCashBalanceFigures,
  type OptimalCashBalanceItem,
  type OptimalCashBalanceUnits,
  optimalCashBalanceItems,
} from "./optimal-cash-balance-calc.ts";
export {
  type ClaimLanguage,
  type OptimalCashBalanceClaimFigures,
  optimalCashBalanceClaimFigures,
  optimalCashBalanceClaimText,
  optimalCashBalancePrinciple,
} from "./optimal-cash-balance-claim-text.ts";
export {
  type OptimalCashBalanceClaims,
  optimalCashBalanceClaimValues,
} from "./optimal-cash-balance-claims.ts";
export { hundredths } from "./job-costing-field-rule.ts";
