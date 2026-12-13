import {
  type CostOfCapitalFigures,
  type CostOfCapitalUnits,
  costOfCapitalFigures,
} from "./cost-of-capital-calc.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-56 (D1195): MA-23's weighted average cost of capital. A subpath export of its own (D814)
// holding the field rules and the pure calculation: the page calculates in the browser and the
// `costOfCapital` interpret scope recomputes on the server with the same code. The wire schema is
// cost-of-capital-schema.ts, the exact calculation -calc.ts and the claim gate -claims.ts.

/** The ten inputs as typed, in Tab order; percentages are the percent itself (3.00 is 3.00%). */
export interface CostOfCapitalInput {
  readonly riskFree: string;
  readonly beta: string;
  readonly marketReturn: string;
  readonly dividend: string;
  readonly price: string;
  readonly growth: string;
  readonly debtRate: string;
  readonly taxRate: string;
  readonly debtValue: string;
  readonly equityValue: string;
}
export type CostOfCapitalField = keyof CostOfCapitalInput;

export type CostOfCapitalFieldCode = "required" | "invalid" | "out_of_range" | "below_risk_free";
export interface CostOfCapitalIssue {
  readonly path: readonly [CostOfCapitalField];
  readonly code: CostOfCapitalFieldCode;
}

/** Each field's range in 0.01 units (percent, β) or cents, in Tab order (D1195 ①). */
export const costOfCapitalRanges: Readonly<Record<CostOfCapitalField, readonly [bigint, bigint]>> =
  {
    riskFree: [0n, 2_000n],
    beta: [0n, 500n],
    marketReturn: [0n, 4_000n],
    dividend: [1n, 999_999n],
    price: [1n, 9_999_999n],
    growth: [0n, 2_000n],
    debtRate: [0n, 3_000n],
    taxRate: [0n, 5_000n],
    debtValue: [0n, 9_999_999_999_999n],
    equityValue: [1n, 9_999_999_999_999n],
  };
export const costOfCapitalFields = Object.keys(costOfCapitalRanges) as CostOfCapitalField[];

type Code = CostOfCapitalFieldCode | undefined;
/** Leading zeros are accepted; a sign parses so that −1 reads as out of range. */
const DECIMAL = /^-?\d{1,16}(?:\.\d{1,2})?$/u;

/** Empty or whitespace only is "left empty" on the page and in the schema alike. */
export const isBlank = (value: string) => value.trim() === "";

/** One field on its own: required, at most two decimals, within its range. */
function fieldIssue(field: CostOfCapitalField, value: string): Code {
  if (isBlank(value)) return "required";
  if (!DECIMAL.test(value)) return "invalid";
  const [low, high] = costOfCapitalRanges[field];
  const units = hundredths(value);
  return units < low || units > high ? "out_of_range" : undefined;
}

/** The only cross-field rule: Rm below Rf, judged only when both are valid on their own. */
function belowRiskFree(input: CostOfCapitalInput, own: Map<CostOfCapitalField, Code>): Code {
  if (own.get("riskFree") || own.get("marketReturn")) return undefined;
  return hundredths(input.marketReturn) < hundredths(input.riskFree)
    ? "below_risk_free"
    : undefined;
}

/** Every field's problem in Tab order. */
export function costOfCapitalFieldIssues(input: CostOfCapitalInput): CostOfCapitalIssue[] {
  const own = new Map(costOfCapitalFields.map((field) => [field, fieldIssue(field, input[field])]));
  const cross = belowRiskFree(input, own);
  if (cross) own.set("marketReturn", cross);
  return costOfCapitalFields.flatMap((field): CostOfCapitalIssue[] => {
    const code = own.get(field);
    return code ? [{ path: [field], code }] : [];
  });
}

/** The input in 0.01 units and cents; only for input without field issues. */
export function costOfCapitalUnits(input: CostOfCapitalInput): CostOfCapitalUnits {
  const units = costOfCapitalFields.map((field) => [field, hundredths(input[field])] as const);
  return Object.fromEntries(units) as Record<CostOfCapitalField, bigint>;
}

/** Some field is empty, malformed or out of range; nothing is shown. */
export interface CostOfCapitalFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly CostOfCapitalIssue[];
}
export type CostOfCapitalResult = CostOfCapitalFigures | CostOfCapitalFieldProblems;

/** MA-23's figures and claims, or the field problems. */
export function calculateCostOfCapital(input: CostOfCapitalInput): CostOfCapitalResult {
  const issues = costOfCapitalFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return costOfCapitalFigures(costOfCapitalUnits(input));
}

export type { CostOfCapitalFigures, CostOfCapitalUnits } from "./cost-of-capital-calc.ts";
export {
  type ClaimLanguage,
  type CostOfCapitalClaimFigures,
  costOfCapitalClaimFigures,
  costOfCapitalClaimText,
  costOfCapitalEquityWeight,
  costOfCapitalPrinciple,
} from "./cost-of-capital-claim-text.ts";
export { type CostOfCapitalClaims, costOfCapitalClaimValues } from "./cost-of-capital-claims.ts";
export { hundredths } from "./job-costing-field-rule.ts";
