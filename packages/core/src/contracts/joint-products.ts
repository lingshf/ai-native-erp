import { hundredths, jobCostingFieldIssue } from "./job-costing-field-rule.ts";
import {
  type JointProductBasis,
  type JointProductsBasis,
  type JointProductsFigures,
  jointProductsShown,
} from "./joint-products-calc.ts";

// FAMA-44 (D1130): MA-18's joint cost allocation by physical units, sales value at split-off and
// net realisable value, and the sell-or-process-further decision. A subpath export of its own
// (D814) holding the field rules and the pure calculation: the page calculates in the browser and
// the `jointProducts` interpret scope recomputes on the server with the same code. MA-15's field
// rule (`jobCostingFieldIssue`, D1095) is called, never copied. The wire schema is
// joint-products-schema.ts and the methods -calc.ts. Product names stay on the page.

export const MIN_PRODUCTS = 2;
export const MAX_PRODUCTS = 3;

/** A processing plan as typed: the further cost and the unit price after processing. */
export interface FurtherProcessingInput {
  readonly cost: string;
  readonly finalPrice: string;
}
/** One joint product as typed; `further` is null when it is sold at split-off. */
export interface JointProductInput {
  readonly quantity: string;
  readonly splitPrice: string;
  readonly further: FurtherProcessingInput | null;
}
export interface JointProductsInput {
  readonly jointCost: string;
  readonly products: readonly JointProductInput[];
}

export type JointProductsFieldCode =
  | "required"
  | "invalid_decimal"
  | "too_large"
  | "out_of_range"
  | "further_incomplete"
  | "nrv_not_positive";
export type JointProductField = "quantity" | "splitPrice";
export type FurtherProcessingField = keyof FurtherProcessingInput;
export type JointProductsPath =
  | readonly ["jointCost"]
  | readonly ["products", number]
  | readonly ["products", number, JointProductField]
  | readonly ["products", number, "further", FurtherProcessingField];
export interface JointProductsIssue {
  readonly path: JointProductsPath;
  readonly code: JointProductsFieldCode;
}

/** 99,999,999 units; 999,999.99 per unit, in cents. */
const QUANTITY_MAX = 99_999_999n;
const PRICE_MAX = 99_999_999n;
const INTEGER = /^\d{1,12}$/u;
const blank = (value: string) => value.trim() === "";

/** A cost of 0.00 to 999,999,999.99, MA-15's amount rule; a negative is out of range. */
function costIssue(value: string): JointProductsFieldCode | undefined {
  if (blank(value)) return "required";
  const code = jobCostingFieldIssue("budgetedOverhead", value);
  return code === "too_small" ? "out_of_range" : (code as JointProductsFieldCode | undefined);
}

/** A unit price of 0.01 to 999,999.99. */
function priceIssue(value: string): JointProductsFieldCode | undefined {
  const code = costIssue(value);
  if (code) return code;
  const cents = hundredths(value);
  if (cents === 0n) return "out_of_range";
  return cents > PRICE_MAX ? "too_large" : undefined;
}

/** A whole number of units, 1 to 99,999,999. */
function quantityIssue(value: string): JointProductsFieldCode | undefined {
  if (blank(value)) return "required";
  if (!INTEGER.test(value) || BigInt(value) < 1n) return "out_of_range";
  return BigInt(value) > QUANTITY_MAX ? "too_large" : undefined;
}

type FieldRule = (value: string) => JointProductsFieldCode | undefined;
const productRules: Record<JointProductField, FieldRule> = {
  quantity: quantityIssue,
  splitPrice: priceIssue,
};
const furtherRules: Record<FurtherProcessingField, FieldRule> = {
  cost: costIssue,
  finalPrice: priceIssue,
};
/** A plan is typed in full: an empty field in it is incomplete, not missing. */
const furtherCode = (value: string, rule: FieldRule) =>
  blank(value) ? "further_incomplete" : rule(value);

/** One product's problems: each field, then a processing plan worth nothing. */
function productIssues(row: JointProductInput, index: number): JointProductsIssue[] {
  const found: JointProductsIssue[] = [];
  for (const [field, rule] of Object.entries(productRules) as [JointProductField, FieldRule][]) {
    const code = rule(row[field]);
    if (code) found.push({ path: ["products", index, field], code });
  }
  const { further } = row;
  if (!further) return found;
  for (const [field, rule] of Object.entries(furtherRules) as [
    FurtherProcessingField,
    FieldRule,
  ][]) {
    const code = furtherCode(further[field], rule);
    if (code) found.push({ path: ["products", index, "further", field], code });
  }
  if (found.length) return found;
  const nrv = BigInt(row.quantity) * hundredths(further.finalPrice) - hundredths(further.cost);
  return nrv > 0n ? found : [{ path: ["products", index], code: "nrv_not_positive" }];
}

/** Every field's problem, in the order of the form; the product count is the schema's. */
export function jointProductsFieldIssues(input: JointProductsInput): JointProductsIssue[] {
  const joint = costIssue(input.jointCost);
  return [
    ...(joint ? [{ path: ["jointCost"] as const, code: joint }] : []),
    ...input.products.flatMap(productIssues),
  ];
}

/** Some field is empty, malformed or out of range; nothing is shown. */
export interface JointProductsFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly JointProductsIssue[];
}
export type JointProductsResult = JointProductsFigures | JointProductsFieldProblems;

function productBasis(row: JointProductInput): JointProductBasis {
  return {
    quantity: BigInt(row.quantity),
    splitPrice: hundredths(row.splitPrice),
    further: row.further
      ? { cost: hundredths(row.further.cost), finalPrice: hundredths(row.further.finalPrice) }
      : null,
  };
}

/** The input as cents and whole units; only for input without field issues. */
export function jointProductsBasis(input: JointProductsInput): JointProductsBasis {
  return { jointCost: hundredths(input.jointCost), products: input.products.map(productBasis) };
}

/** MA-18's three allocations side by side and the processing decisions. */
export function calculateJointProducts(input: JointProductsInput): JointProductsResult {
  const issues = jointProductsFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return jointProductsShown(jointProductsBasis(input));
}

export {
  type JointProductDecision,
  type JointProductFigures,
  type JointProductsBasis,
  type JointProductsFigures,
  type JointUnitCosts,
  jointProductsShown,
  type ProcessingChoice,
} from "./joint-products-calc.ts";
