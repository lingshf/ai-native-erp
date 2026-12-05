import { z } from "zod";
import { activityCostingFigures, type ActivityCostingFigures } from "./activity-costing-calc.ts";

// FAMA-15 (D923, D933): activity-based costing against one plant-wide labour-hour rate (MA-7). A
// subpath export of its own (D814) holding the one input rule and the pure calculation: the page
// calculates in the browser and the `activityCosting` interpret scope recomputes on the server.
export interface ActivityCostingProduct {
  readonly name: string;
  /** Units produced; more than 0, six places at most. */
  readonly units: string;
  /** Direct materials and direct labour per unit; two places at most. */
  readonly unitDirectCost: string;
  /** Direct labour hours of the whole output; six places at most. */
  readonly laborHours: string;
}
export interface ActivityCostingActivity {
  readonly name: string;
  /** The activity's cost pool; two places at most. */
  readonly cost: string;
  /** The cost driver's name, such as "setups". */
  readonly driver: string;
  /** Driver quantity used by each product, in the order of `products` (D933 ①). */
  readonly usage: readonly string[];
}
export interface ActivityCostingInputs {
  readonly products: readonly ActivityCostingProduct[];
  readonly activities: readonly ActivityCostingActivity[];
}
export type ActivityCostingTable = keyof ActivityCostingInputs;
export type ActivityCostingField =
  | keyof ActivityCostingProduct
  | Exclude<keyof ActivityCostingActivity, "usage">
  | "usage";
export const ACTIVITY_COSTING_MAX_ROWS = 10;
/** The request's own cap; 11..20 rows reach the calculation and are refused there (D912). */
const MAX_SENT_ROWS = 20;
const MAX_NAME = 40;

const QUANTITY = /^(?:0|[1-9]\d{0,9})(?:\.\d{1,6})?$/u;
const AMOUNT = /^(?:0|[1-9]\d{0,12})(?:\.\d{1,2})?$/u;
const QUANTITY_LIMIT = "1000000000";
const AMOUNT_LIMIT = "1000000000000";
const fieldRules: Record<
  Exclude<ActivityCostingField, "name" | "driver">,
  { pattern: RegExp; limit: string; positive?: true }
> = {
  units: { pattern: QUANTITY, limit: QUANTITY_LIMIT, positive: true },
  unitDirectCost: { pattern: AMOUNT, limit: AMOUNT_LIMIT },
  laborHours: { pattern: QUANTITY, limit: QUANTITY_LIMIT },
  usage: { pattern: QUANTITY, limit: QUANTITY_LIMIT },
  cost: { pattern: AMOUNT, limit: AMOUNT_LIMIT },
};

/** Compared as text, never through Number (D911 ①); the patterns refuse longer integer parts. */
function exceeds(value: string, limit: string): boolean {
  const [integer = "", fraction = ""] = value.split(".");
  if (integer.length < limit.length) return false;
  return integer !== limit || /[1-9]/u.test(fraction);
}

export type ActivityCostingFieldCode =
  | "invalid_name"
  | "invalid_decimal"
  | "too_large"
  | "not_positive";
export type ActivityCostingIssueCode =
  | ActivityCostingFieldCode
  | "products_out_of_range"
  | "activities_out_of_range"
  | "duplicate_name"
  | "usage_mismatch"
  | "zero_driver_total";
export interface ActivityCostingIssue {
  readonly table: ActivityCostingTable;
  /** The row the issue is on, from 1; absent for a row count out of range. */
  readonly row?: number;
  readonly field?: ActivityCostingField;
  /** For a driver quantity, the product's row (from 1). */
  readonly product?: number;
  readonly code: ActivityCostingIssueCode;
}

/** The request's cap on a name's raw text, so the page refuses whatever the schema would (D933 ⑦). */
const MAX_RAW_NAME = MAX_NAME * 2;

/** A name or driver is 1–40 characters once trimmed, and at most 80 UTF-16 units as typed. */
const nameIssue = (value: unknown): ActivityCostingFieldCode | undefined =>
  typeof value === "string" &&
  value.length <= MAX_RAW_NAME &&
  value.trim() !== "" &&
  [...value.trim()].length <= MAX_NAME
    ? undefined
    : "invalid_name";

/** The problem with one field's text, or undefined when it is well-formed and in range. */
export function activityCostingFieldIssue(
  field: ActivityCostingField,
  value: unknown,
): ActivityCostingFieldCode | undefined {
  if (field === "name" || field === "driver") return nameIssue(value);
  const rule = fieldRules[field];
  if (typeof value !== "string" || !rule.pattern.test(value)) return "invalid_decimal";
  if (exceeds(value, rule.limit)) return "too_large";
  return rule.positive && !/[1-9]/u.test(value) ? "not_positive" : undefined;
}

const productFields = ["name", "units", "unitDirectCost", "laborHours"] as const;
const activityFields = ["name", "cost", "driver"] as const;

function cellIssues<Row>(
  table: ActivityCostingTable,
  row: Row,
  index: number,
  fields: readonly (keyof Row & ActivityCostingField)[],
): ActivityCostingIssue[] {
  return fields.flatMap((field) => {
    const code = activityCostingFieldIssue(field, row[field]);
    return code ? [{ table, row: index + 1, field, code }] : [];
  });
}

function usageFieldIssues(activity: ActivityCostingActivity, index: number) {
  return activity.usage.flatMap((quantity, at): ActivityCostingIssue[] => {
    const code = activityCostingFieldIssue("usage", quantity);
    return code
      ? [{ table: "activities", row: index + 1, field: "usage", product: at + 1, code }]
      : [];
  });
}

/** Every field's problem, in the order of the form; row counts and names are not checked here. */
export function activityCostingFieldIssues(inputs: ActivityCostingInputs): ActivityCostingIssue[] {
  return [
    ...inputs.products.flatMap((product, index) =>
      cellIssues("products", product, index, productFields),
    ),
    ...inputs.activities.flatMap((activity, index) => [
      ...cellIssues("activities", activity, index, activityFields),
      ...usageFieldIssues(activity, index),
    ]),
  ];
}

/** A row whose trimmed name an earlier row of the same table already has. */
function duplicates(table: ActivityCostingTable, names: readonly string[]) {
  const trimmed = names.map((name) => name.trim());
  return trimmed.flatMap((name, index) =>
    name !== "" && trimmed.indexOf(name) < index
      ? [{ table, row: index + 1, field: "name" as const, code: "duplicate_name" as const }]
      : [],
  );
}

const inRange = (rows: number) => rows >= 1 && rows <= ACTIVITY_COSTING_MAX_ROWS;
const isZero = (quantity: string) => !/[1-9]/u.test(quantity);

/** Each activity's driver quantities: one per product, and not all zero. */
function usageIssues({ products, activities }: ActivityCostingInputs): ActivityCostingIssue[] {
  return activities.flatMap((activity, index): ActivityCostingIssue[] => {
    const row = index + 1;
    if (activity.usage.length !== products.length)
      return [{ table: "activities", row, field: "usage", code: "usage_mismatch" }];
    return activity.usage.every(isZero)
      ? [{ table: "activities", row, field: "usage", code: "zero_driver_total" }]
      : [];
  });
}

/** The field problems, then the whole-table rules: 1..10 rows, unique names, usable drivers. */
export function activityCostingIssues(inputs: ActivityCostingInputs): ActivityCostingIssue[] {
  const fields = activityCostingFieldIssues(inputs);
  const { products, activities } = inputs;
  const ranges: ActivityCostingIssue[] = [
    ...(inRange(products.length)
      ? []
      : [{ table: "products" as const, code: "products_out_of_range" as const }]),
    ...(inRange(activities.length)
      ? []
      : [{ table: "activities" as const, code: "activities_out_of_range" as const }]),
  ];
  return [
    ...fields,
    ...ranges,
    ...duplicates(
      "products",
      products.map(({ name }) => name),
    ),
    ...duplicates(
      "activities",
      activities.map(({ name }) => name),
    ),
    ...(fields.length || ranges.length ? [] : usageIssues(inputs)),
  ];
}

const text = z.string().max(40);
const name = z.string().max(MAX_RAW_NAME);
/**
 * Exactly these fields, each by the rule above; row counts (an empty table too) and the other
 * whole-table rules are the calculation's (D923 ⑥, D933 ⑦).
 */
export const activityCostingInputSchema = z
  .strictObject({
    products: z
      .array(z.strictObject({ name, units: text, unitDirectCost: text, laborHours: text }))
      .max(MAX_SENT_ROWS),
    activities: z
      .array(
        z.strictObject({ name, cost: text, driver: name, usage: z.array(text).max(MAX_SENT_ROWS) }),
      )
      .max(MAX_SENT_ROWS),
  })
  .superRefine((inputs, context) => {
    for (const { table, row = 1, field, product, code } of activityCostingFieldIssues(inputs))
      context.addIssue({
        code: "custom",
        path: [table, row - 1, field ?? "", ...(product === undefined ? [] : [product - 1])],
        message: code,
      });
  });

export type ActivityCostingResult =
  | ActivityCostingFigures
  | { readonly status: "invalid"; readonly issues: readonly ActivityCostingIssue[] };

/** The rates and both methods' costs of MA-7, or the problems when an input breaks a rule. */
export function calculateActivityCosting(inputs: ActivityCostingInputs): ActivityCostingResult {
  const issues = activityCostingIssues(inputs);
  return issues.length ? { status: "invalid", issues } : activityCostingFigures(inputs);
}

export type {
  ActivityCostingExtremes,
  ActivityCostingFigures,
  ActivityCostingNotApplicable,
  ActivityCostingProductResult,
  ActivityCostingTraditional,
  ActivityCostingVerdict,
} from "./activity-costing-calc.ts";
export { activityCostingExtremes, activityCostingTotals } from "./activity-costing-calc.ts";
