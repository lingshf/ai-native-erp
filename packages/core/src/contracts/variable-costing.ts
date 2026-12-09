import { hundredths } from "./job-costing-calc.ts";
import { type JobCostingFieldCode, jobCostingFieldIssue } from "./job-costing-field-rule.ts";
import type { VariableCostingBasis } from "./variable-costing-calc.ts";
import { type VariableCostingFigures, variableCostingShown } from "./variable-costing-figures.ts";

// FAMA-39 (D1090): variable costing against absorption costing, one product, one period, first in
// first out (MA-16). A subpath export of its own (D814) holding the field rules and the pure
// calculation: the page calculates in the browser and the `variableCosting` interpret scope
// recomputes on the server with the same code. MA-15's field rule (`jobCostingFieldIssue`) is
// called, never copied. The wire schema is variable-costing-schema.ts, the exact layer -calc.ts
// and the shown layer -figures.ts.

export const variableCostingFields = [
  "unitPrice",
  "unitVariableProductionCost",
  "fixedManufacturingOverhead",
  "unitVariableSellingAdmin",
  "fixedSellingAdmin",
  "beginningUnits",
  "beginningFixedOverheadPerUnit",
  "productionUnits",
  "salesUnits",
] as const;
export type VariableCostingField = (typeof variableCostingFields)[number];
/** Nine strings as typed; there are no rows. */
export type VariableCostingInputs = Readonly<Record<VariableCostingField, string>>;

const unitFields = new Set<VariableCostingField>([
  "beginningUnits",
  "productionUnits",
  "salesUnits",
]);
export const isVariableCostingUnitsField = (field: VariableCostingField) => unitFields.has(field);
/** Units fields that may be 0; production may not, F / P divides by it. */
const zeroUnitsAllowed = new Set<VariableCostingField>(["beginningUnits", "salesUnits"]);
const UNITS_MAX = 999_999_999n;

/** The bounds as text, for the page's "too small" and "too large" messages. */
export function variableCostingLimits(field: VariableCostingField) {
  if (isVariableCostingUnitsField(field))
    return { min: zeroUnitsAllowed.has(field) ? "0" : "1", max: "999,999,999" };
  return { min: field === "unitPrice" ? "0.01" : "0.00", max: "999,999,999.99" };
}

export type VariableCostingFieldCode =
  | Exclude<JobCostingFieldCode, "unknown_status">
  | "not_applicable";
export interface VariableCostingIssue {
  readonly path: readonly [VariableCostingField];
  readonly code: VariableCostingFieldCode;
}

/** MA-15's rule for one value; "unknown_status" belongs to its job status field alone. */
const fieldIssue = (rule: Parameters<typeof jobCostingFieldIssue>[0], value: string) =>
  jobCostingFieldIssue(rule, value) as VariableCostingFieldCode | undefined;

/** MA-15's units rule, narrowed to 999,999,999 and, for two fields, widened to 0. */
function unitsIssue(field: VariableCostingField, value: string) {
  const code = fieldIssue("units", value);
  if (code === "too_small" && value === "0" && zeroUnitsAllowed.has(field)) return undefined;
  if (code) return code;
  return BigInt(value) > UNITS_MAX ? "too_large" : undefined;
}

/** One field's own problem: MA-15's budgeted hours rule (from 0.01) for the price, its budgeted
 * overhead rule (from 0.00) for the other amounts. */
function ownIssue(
  field: VariableCostingField,
  value: string,
): VariableCostingFieldCode | undefined {
  if (isVariableCostingUnitsField(field)) return unitsIssue(field, value);
  return fieldIssue(field === "unitPrice" ? "budgetedLabourHours" : "budgetedOverhead", value);
}

/** The two cross-field rules, judged only when the fields they read are each valid. */
function crossIssue(
  field: VariableCostingField,
  inputs: VariableCostingInputs,
): VariableCostingFieldCode | undefined {
  const valid = (...fields: VariableCostingField[]) =>
    fields.every((each) => !ownIssue(each, inputs[each]));
  if (field === "beginningFixedOverheadPerUnit" && valid("beginningUnits"))
    return inputs.beginningUnits === "0" && hundredths(inputs[field]) !== 0n
      ? "not_applicable"
      : undefined;
  if (field === "salesUnits" && valid("beginningUnits", "productionUnits")) {
    const available = BigInt(inputs.beginningUnits) + BigInt(inputs.productionUnits);
    return BigInt(inputs.salesUnits) > available ? "too_large" : undefined;
  }
  return undefined;
}

/** Every field's problem, in the order of the form. */
export function variableCostingFieldIssues(inputs: VariableCostingInputs): VariableCostingIssue[] {
  return variableCostingFields.flatMap((field): VariableCostingIssue[] => {
    const code = ownIssue(field, inputs[field]) ?? crossIssue(field, inputs);
    return code ? [{ path: [field], code }] : [];
  });
}

/** Some field is malformed, out of range or inconsistent; nothing is calculated. */
export interface VariableCostingFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly VariableCostingIssue[];
}
export type VariableCostingResult = VariableCostingFigures | VariableCostingFieldProblems;

/** The inputs as cents and units; only for inputs without field issues. */
function basisOf(inputs: VariableCostingInputs): VariableCostingBasis {
  return {
    unitPrice: hundredths(inputs.unitPrice),
    unitVariableProductionCost: hundredths(inputs.unitVariableProductionCost),
    fixedManufacturingOverhead: hundredths(inputs.fixedManufacturingOverhead),
    unitVariableSellingAdmin: hundredths(inputs.unitVariableSellingAdmin),
    fixedSellingAdmin: hundredths(inputs.fixedSellingAdmin),
    beginningUnits: BigInt(inputs.beginningUnits),
    beginningFixedOverheadPerUnit: hundredths(inputs.beginningFixedOverheadPerUnit),
    productionUnits: BigInt(inputs.productionUnits),
    salesUnits: BigInt(inputs.salesUnits),
  };
}

/** MA-16's two income statements and the fixed overhead that separates them. */
export function calculateVariableCosting(inputs: VariableCostingInputs): VariableCostingResult {
  const issues = variableCostingFieldIssues(inputs);
  if (issues.length) return { status: "fieldIssues", issues };
  return variableCostingShown(basisOf(inputs));
}

export {
  type ExactVariableCosting,
  type FixedOverheadInInventory,
  type InventoryFlow,
  inventoryFlow,
  type VariableCostingBasis,
  variableCostingExact,
} from "./variable-costing-calc.ts";
export { directionOf, variableCostingShown } from "./variable-costing-figures.ts";
export type {
  AbsorptionCostingStatement,
  EndingInventory,
  VariableCostingDirection,
  VariableCostingFigures,
  VariableCostingStatement,
} from "./variable-costing-figures.ts";
