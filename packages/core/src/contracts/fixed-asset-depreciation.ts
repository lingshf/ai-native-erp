import {
  type DebtInvestmentField,
  type DebtInvestmentFieldCode,
  debtInvestmentFieldIssue,
  debtInvestmentLimits,
} from "./debt-investment.ts";
import { hundredths } from "./effective-interest.ts";
import { type DepreciationMethod, depreciationMethods } from "./fixed-asset-depreciation-calc.ts";
import {
  type FixedAssetDepreciationFigures,
  fixedAssetDepreciationShown,
} from "./fixed-asset-depreciation-figures.ts";

// FAMA-38 (D1086): fixed asset depreciation methods (FA-20). A subpath export of its own (D814)
// holding the field rules and the pure calculation: the page calculates in the browser and the
// `fixedAssetDepreciation` interpret scope recomputes on the server with the same code. FIN-1's
// field rules are called, never copied. The wire schema is fixed-asset-depreciation-schema.ts,
// the exact layer -calc.ts and the shown layer -figures.ts.

export interface FixedAssetDepreciationInputs {
  /** The asset's original cost, 0.01–999,999,999.99. */
  readonly cost: string;
  /** The expected residual value, 0.00 up to (not including) the cost. */
  readonly residualValue: string;
  /** A whole number of years, 1–50. */
  readonly usefulLifeYears: string;
  /** `straightLine`, `doubleDeclining` or `sumOfYears`. */
  readonly method: string;
}
export const fixedAssetDepreciationFields = [
  "cost",
  "residualValue",
  "usefulLifeYears",
  "method",
] as const;
export type FixedAssetDepreciationField = (typeof fixedAssetDepreciationFields)[number];
type AmountField = Exclude<FixedAssetDepreciationField, "method">;

/** The FIN-1 field whose rule each amount or count takes; the useful life then narrows it to 50. */
const finOneRule: Record<AmountField, DebtInvestmentField> = {
  cost: "faceValue",
  residualValue: "transactionCosts",
  usefulLifeYears: "periods",
};
const MAX_YEARS = 50;

/** The bounds as text, for the page's "too small" and "too large" messages. */
export function fixedAssetDepreciationLimits(field: AmountField) {
  const limits = debtInvestmentLimits(finOneRule[field]);
  return field === "usefulLifeYears" ? { ...limits, max: String(MAX_YEARS) } : limits;
}

export type FixedAssetDepreciationFieldCode = DebtInvestmentFieldCode | "invalid_method";
export interface FixedAssetDepreciationIssue {
  readonly path: readonly [FixedAssetDepreciationField];
  readonly code: FixedAssetDepreciationFieldCode;
}

export const isDepreciationMethod = (value: unknown): value is DepreciationMethod =>
  depreciationMethods.some((method) => method === value);

/** One field's own problem by FIN-1's rule; a method outside the three is `invalid_method`. */
function ownIssue(
  field: FixedAssetDepreciationField,
  value: string,
): FixedAssetDepreciationFieldCode | undefined {
  if (field === "method") return isDepreciationMethod(value) ? undefined : "invalid_method";
  const code = debtInvestmentFieldIssue(finOneRule[field], value);
  if (code || field !== "usefulLifeYears") return code;
  return Number(value) > MAX_YEARS ? "too_large" : undefined;
}

/** A well-formed residual value at or above a valid cost leaves nothing to depreciate (D1086). */
function residualReachesCost(inputs: FixedAssetDepreciationInputs): boolean {
  if (ownIssue("cost", inputs.cost) || ownIssue("residualValue", inputs.residualValue))
    return false;
  return hundredths(inputs.residualValue) >= hundredths(inputs.cost);
}

/** Every field's problem, in the order of the form. */
export function fixedAssetDepreciationFieldIssues(
  inputs: FixedAssetDepreciationInputs,
): FixedAssetDepreciationIssue[] {
  return fixedAssetDepreciationFields.flatMap((field): FixedAssetDepreciationIssue[] => {
    const code = ownIssue(field, inputs[field]);
    if (code) return [{ path: [field], code }];
    const late = field === "residualValue" && residualReachesCost(inputs);
    return late ? [{ path: [field], code: "too_large" }] : [];
  });
}

/** Some field is malformed or out of range; nothing is calculated. */
export interface FixedAssetDepreciationFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly FixedAssetDepreciationIssue[];
}
export type FixedAssetDepreciationResult =
  | FixedAssetDepreciationFigures
  | FixedAssetDepreciationFieldProblems;

/** FA-20's three schedules side by side and the selected method's first-year entry. */
export function calculateFixedAssetDepreciation(
  inputs: FixedAssetDepreciationInputs,
): FixedAssetDepreciationResult {
  const issues = fixedAssetDepreciationFieldIssues(inputs);
  if (issues.length) return { status: "fieldIssues", issues };
  const basis = {
    cost: hundredths(inputs.cost),
    residual: hundredths(inputs.residualValue),
    years: Number(inputs.usefulLifeYears),
  };
  return fixedAssetDepreciationShown(basis, inputs.method as DepreciationMethod);
}

export {
  type DepreciationBasis,
  type DepreciationMethod,
  depreciationMethods,
  doubleDecliningSchedule,
  type ExactDepreciationRow,
  type ExactDepreciationSchedule,
  everyYearEqual,
  scheduleOf,
  straightLineSchedule,
  sumOfYearsSchedule,
} from "./fixed-asset-depreciation-calc.ts";
export {
  fixedAssetDepreciationAccounts,
  fixedAssetDepreciationContextResult,
} from "./fixed-asset-depreciation-figures.ts";
export type {
  DepreciationByMethod,
  DepreciationEntryLine,
  DepreciationRow,
  FixedAssetDepreciationAccount,
  FixedAssetDepreciationContextResult,
  FixedAssetDepreciationFigures,
} from "./fixed-asset-depreciation-figures.ts";
