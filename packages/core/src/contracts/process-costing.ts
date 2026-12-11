import { z } from "zod";
import { exactInputs, weightedEquivalentUnits } from "./process-costing-calc.ts";
import { add, compare, isZero } from "./process-costing-ratio.ts";
import { processCostingFigures, type ProcessCostingFigures } from "./process-costing-shown.ts";

// FAMA-17 (D937): process costing with equivalent units, one production step (MA-8). A subpath
// export of its own (D814) holding the one input rule and the pure calculation: the page
// calculates in the browser and the `processCosting` interpret scope recomputes on the server.
export const processCostingFields = [
  "openingUnits",
  "openingCompletion",
  "openingMaterials",
  "openingConversion",
  "unitsStarted",
  "unitsCompleted",
  "endingCompletion",
  "currentMaterials",
  "currentConversion",
] as const;
export type ProcessCostingField = (typeof processCostingFields)[number];
/** Nine fixed decimal strings; there are no rows. */
export type ProcessCostingInputs = Readonly<Record<ProcessCostingField, string>>;

type FieldKind = "units" | "percent" | "amount";
const kinds: Record<ProcessCostingField, FieldKind> = {
  openingUnits: "units",
  openingCompletion: "percent",
  openingMaterials: "amount",
  openingConversion: "amount",
  unitsStarted: "units",
  unitsCompleted: "units",
  endingCompletion: "percent",
  currentMaterials: "amount",
  currentConversion: "amount",
};
/** Each kind's shape and upper bound (D937 ⑧); the patterns refuse a minus sign. */
const rules: Record<FieldKind, { pattern: RegExp; limit: string }> = {
  units: { pattern: /^(?:0|[1-9]\d{0,9})(?:\.\d{1,6})?$/u, limit: "1000000000" },
  percent: { pattern: /^(?:0|[1-9]\d{0,2})(?:\.\d{1,2})?$/u, limit: "100" },
  amount: { pattern: /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u, limit: "1000000000000" },
};

/** Compared as text, never through Number (D911 ①); the patterns refuse longer integer parts. */
function exceeds(value: string, limit: string): boolean {
  const [integer = "", fraction = ""] = value.split(".");
  if (integer.length < limit.length) return false;
  return integer !== limit || /[1-9]/u.test(fraction);
}

export type ProcessCostingFieldCode = "invalid_decimal" | "too_large";
export type ProcessCostingIssueCode =
  | ProcessCostingFieldCode
  | "completed_exceeds_available"
  | "opening_cost_without_units"
  | "zero_equivalent_units";
export interface ProcessCostingIssue {
  /** The field the issue is on; absent for `zero_equivalent_units`. */
  readonly field?: ProcessCostingField;
  /** For `zero_equivalent_units`, which cost's equivalent units are zero. */
  readonly cost?: "materials" | "conversion";
  readonly code: ProcessCostingIssueCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range. */
export function processCostingFieldIssue(
  field: ProcessCostingField,
  value: unknown,
): ProcessCostingFieldCode | undefined {
  const rule = rules[kinds[field]];
  if (typeof value !== "string" || !rule.pattern.test(value)) return "invalid_decimal";
  return exceeds(value, rule.limit) ? "too_large" : undefined;
}

/** Every field's problem, in the order of the form. */
export function processCostingFieldIssues(inputs: ProcessCostingInputs): ProcessCostingIssue[] {
  return processCostingFields.flatMap((field) => {
    const code = processCostingFieldIssue(field, inputs[field]);
    return code ? [{ field, code }] : [];
  });
}

/** The whole-set rules of well-formed inputs; only the calculation runs these (D937 ⑧). */
function wholeSetIssues(inputs: ProcessCostingInputs): ProcessCostingIssue[] {
  const q = exactInputs(inputs);
  const issues: ProcessCostingIssue[] = [];
  if (compare(q.unitsCompleted, add(q.openingUnits, q.unitsStarted)) > 0)
    issues.push({ field: "unitsCompleted", code: "completed_exceeds_available" });
  if (isZero(q.openingUnits) && !isZero(add(q.openingMaterials, q.openingConversion)))
    issues.push({ field: "openingUnits", code: "opening_cost_without_units" });
  if (issues.length) return issues;
  const equivalentUnits = weightedEquivalentUnits(q);
  return (["materials", "conversion"] as const).flatMap((cost) =>
    isZero(equivalentUnits[cost]) ? [{ cost, code: "zero_equivalent_units" as const }] : [],
  );
}

/** The field problems, then the whole-set rules once every field is well-formed. */
export function processCostingIssues(inputs: ProcessCostingInputs): ProcessCostingIssue[] {
  const fields = processCostingFieldIssues(inputs);
  return fields.length ? fields : wholeSetIssues(inputs);
}

const text = z.string().max(40);
/**
 * Exactly these nine fields, each by the rule above; the whole-set rules are the calculation's
 * (D937 ⑧). A `result` sent along is an unknown key and fails (D940 ②).
 */
export const processCostingInputSchema = z
  .strictObject(
    Object.fromEntries(processCostingFields.map((field) => [field, text])) as Record<
      ProcessCostingField,
      typeof text
    >,
  )
  .superRefine((inputs, context) => {
    for (const { field = "", code } of processCostingFieldIssues(inputs))
      context.addIssue({ code: "custom", path: [field], message: code });
  });

export type ProcessCostingResult =
  | ProcessCostingFigures
  | { readonly status: "invalid"; readonly issues: readonly ProcessCostingIssue[] };

/** Both methods of MA-8 and their difference, or the problems when an input breaks a rule. */
export function calculateProcessCosting(inputs: ProcessCostingInputs): ProcessCostingResult {
  const issues = processCostingIssues(inputs);
  return issues.length ? { status: "invalid", issues } : processCostingFigures(inputs);
}

export type {
  ProcessCostingAllocation,
  ProcessCostingAverageUnitCost,
  ProcessCostingClaims,
  ProcessCostingDifference,
  ProcessCostingFifo,
  ProcessCostingFigures,
  ProcessCostingWeightedAverage,
} from "./process-costing-shown.ts";
export { processCostingClaims } from "./process-costing-shown.ts";
export { processCostingExact, type ProcessCostingExact } from "./process-costing-calc.ts";
export type { Ratio } from "./process-costing-ratio.ts";
