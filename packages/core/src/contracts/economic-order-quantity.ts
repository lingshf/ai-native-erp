import {
  type EconomicOrderQuantityBasis,
  type EconomicOrderQuantityFacts,
  type EconomicOrderQuantityFigures,
  economicOrderQuantityShown,
} from "./economic-order-quantity-calc.ts";
import { hundredths, jobCostingFieldIssue } from "./job-costing-field-rule.ts";

// FAMA-49 (D1142): MA-20's economic order quantity and reorder point. A subpath export of its own
// (D814) holding the field rules and the pure calculation: the page calculates in the browser and
// the `economicOrderQuantity` interpret scope recomputes on the server with the same code. The
// wire schema is economic-order-quantity-schema.ts, the arithmetic -calc.ts and the one claim
// gate -claims.ts.

/** The input as typed; `customQuantity` may be blank (no custom order size). */
export interface EconomicOrderQuantityInput {
  readonly demand: string;
  readonly orderCost: string;
  readonly holdingCost: string;
  readonly workingDays: string;
  readonly leadDays: string;
  readonly safetyStock: string;
  readonly customQuantity?: string;
}
export type EconomicOrderQuantityField = keyof EconomicOrderQuantityInput;

/** The fields in the order of the form (and of the wire schema's keys). */
export const economicOrderQuantityFields = [
  "demand",
  "orderCost",
  "holdingCost",
  "workingDays",
  "leadDays",
  "safetyStock",
  "customQuantity",
] as const satisfies readonly EconomicOrderQuantityField[];

export type EconomicOrderQuantityFieldCode = "required" | "invalid" | "too_large" | "out_of_range";
export interface EconomicOrderQuantityIssue {
  readonly path: readonly [EconomicOrderQuantityField];
  readonly code: EconomicOrderQuantityFieldCode;
}

/** The largest count a quantity field takes; above it is `too_large`. */
const COUNT_MAX = 999_999_999n;
/** The days in a year at most; a working day or lead time above it is `out_of_range`. */
const DAYS_MAX = 366n;
/** A plain whole number, any sign so a negative reads as out of range; 12 digits keep it exact. */
const INTEGER = /^-?(?:0|[1-9]\d{0,11})$/u;

const blank = (value: string) => value.trim() === "";

/** A whole number from `min`; above `max` is `too_large` for a count, else `out_of_range`. */
function wholeIssue(
  value: string,
  min: bigint,
  max: bigint,
): EconomicOrderQuantityFieldCode | undefined {
  if (blank(value)) return "required";
  if (!INTEGER.test(value)) return "invalid";
  const size = BigInt(value);
  if (size < min) return "out_of_range";
  if (size <= max) return undefined;
  return max === COUNT_MAX ? "too_large" : "out_of_range";
}

/** A cost of 0.01 to 999,999,999.99 with at most two places. */
function costIssue(value: string): EconomicOrderQuantityFieldCode | undefined {
  if (blank(value)) return "required";
  const code = jobCostingFieldIssue("budgetedOverhead", value);
  if (code === "invalid_decimal") return "invalid";
  if (code === "too_small") return "out_of_range";
  if (code === "too_large") return code;
  return hundredths(value) === 0n ? "out_of_range" : undefined;
}

/** The lead time: 0 to the working days when those are valid, else to 366. */
function leadIssue(input: EconomicOrderQuantityInput) {
  const days = wholeIssue(input.workingDays, 1n, DAYS_MAX) ? DAYS_MAX : BigInt(input.workingDays);
  return wholeIssue(input.leadDays, 0n, days);
}

type FieldRule = (input: EconomicOrderQuantityInput) => EconomicOrderQuantityFieldCode | undefined;
const fieldRules: Record<EconomicOrderQuantityField, FieldRule> = {
  demand: ({ demand }) => wholeIssue(demand, 1n, COUNT_MAX),
  orderCost: ({ orderCost }) => costIssue(orderCost),
  holdingCost: ({ holdingCost }) => costIssue(holdingCost),
  workingDays: ({ workingDays }) => wholeIssue(workingDays, 1n, DAYS_MAX),
  leadDays: leadIssue,
  safetyStock: ({ safetyStock }) => wholeIssue(safetyStock, 0n, COUNT_MAX),
  customQuantity: ({ customQuantity = "" }) =>
    blank(customQuantity) ? undefined : wholeIssue(customQuantity, 1n, COUNT_MAX),
};

/** Every field's problem in the order of the form. */
export function economicOrderQuantityFieldIssues(
  input: EconomicOrderQuantityInput,
): EconomicOrderQuantityIssue[] {
  return economicOrderQuantityFields.flatMap((field) => {
    const code = fieldRules[field](input);
    return code ? [{ path: [field] as const, code }] : [];
  });
}

/** Some field is empty, malformed or out of range; nothing is shown. */
export interface EconomicOrderQuantityFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly EconomicOrderQuantityIssue[];
}
export type EconomicOrderQuantityResult =
  | EconomicOrderQuantityFigures
  | EconomicOrderQuantityFieldProblems;

/** The result and, when it has figures, the exact facts its claims are decided from (D1142 ⑤). */
export type EconomicOrderQuantityOutcome =
  | { readonly result: EconomicOrderQuantityFigures; readonly facts: EconomicOrderQuantityFacts }
  | { readonly result: EconomicOrderQuantityFieldProblems; readonly facts?: undefined };

/**
 * The input as whole numbers and costs in cents; only for input without field issues. It is also
 * the business key the page compares (D1142 ⑤).
 */
export function economicOrderQuantityBasis(
  input: EconomicOrderQuantityInput,
): EconomicOrderQuantityBasis {
  const custom = input.customQuantity?.trim() ?? "";
  return {
    demand: BigInt(input.demand),
    orderCost: hundredths(input.orderCost),
    holdingCost: hundredths(input.holdingCost),
    workingDays: BigInt(input.workingDays),
    leadDays: BigInt(input.leadDays),
    safetyStock: BigInt(input.safetyStock),
    customQuantity: custom === "" ? undefined : BigInt(custom),
  };
}

/** MA-20's order quantity, annual costs and reorder point, with the facts behind its claims. */
export function calculateEconomicOrderQuantity(
  input: EconomicOrderQuantityInput,
): EconomicOrderQuantityOutcome {
  const issues = economicOrderQuantityFieldIssues(input);
  if (issues.length) return { result: { status: "fieldIssues", issues } };
  return economicOrderQuantityShown(economicOrderQuantityBasis(input));
}

export {
  type EconomicOrderQuantityBasis,
  type EconomicOrderQuantityCustom,
  type EconomicOrderQuantityFacts,
  type EconomicOrderQuantityFigures,
  economicOrderQuantityShown,
} from "./economic-order-quantity-calc.ts";
