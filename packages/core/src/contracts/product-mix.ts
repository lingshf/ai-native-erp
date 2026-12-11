import { z } from "zod";
import {
  hundredths,
  productMixFigures,
  type ProductMixFigures,
  type ProductMixProductShown,
} from "./product-mix-plan.ts";

// FAMA-24 (D993): the product mix under one constrained resource (MA-12). A subpath export of its
// own (D814) holding the input rules and the pure calculation: the page calculates in the browser
// and the `productMix` interpret scope recomputes on the server with the same code.
export interface ProductMixProduct {
  /** 1–40 UTF-16 units as typed, not blank. */
  readonly label: string;
  readonly unitPrice: string;
  readonly unitVariableCost: string;
  /** Hours of the constrained resource one unit takes. */
  readonly resourcePerUnit: string;
  /** A whole number of units; the most that can be sold. */
  readonly maxDemand: string;
}
export interface ProductMixInputs {
  readonly products: readonly ProductMixProduct[];
  /** Hours of the constrained resource available. */
  readonly capacity: string;
  readonly fixedCosts: string;
}
export type ProductMixProductField = keyof ProductMixProduct;
export type ProductMixField = ProductMixProductField | "capacity" | "fixedCosts";
export const productMixProductFields = [
  "label",
  "unitPrice",
  "unitVariableCost",
  "resourcePerUnit",
  "maxDemand",
] as const satisfies readonly ProductMixProductField[];

export const PRODUCT_MIX_MAX_PRODUCTS = 8;
/** The request's own cap; 9..16 products reach the calculation and are refused there (D912). */
const MAX_SENT_PRODUCTS = 16;
const MAX_LABEL = 40;

/** The range of a numeric field: its pattern, its upper limit as text, and whether 0 is allowed. */
interface NumberRule {
  readonly pattern: RegExp;
  readonly limit: string;
  readonly zero: boolean;
}
const decimal = (digits: number) =>
  new RegExp(`^(?:0|[1-9]\\d{0,${digits}})(?:\\.\\d{1,2})?$`, "u");
const rules: Readonly<Record<Exclude<ProductMixField, "label">, NumberRule>> = {
  unitPrice: { pattern: decimal(9), limit: "1000000000", zero: true },
  unitVariableCost: { pattern: decimal(9), limit: "1000000000", zero: true },
  resourcePerUnit: { pattern: decimal(4), limit: "10000", zero: false },
  maxDemand: { pattern: /^(?:0|[1-9]\d{0,6})$/u, limit: "1000000", zero: true },
  capacity: { pattern: decimal(6), limit: "1000000", zero: false },
  fixedCosts: { pattern: decimal(12), limit: "1000000000000", zero: true },
};

/** A numeric field's upper limit as text, for the page's "too large" message. */
export const productMixLimit = (field: Exclude<ProductMixField, "label">) => rules[field].limit;

/** Compared as text, never through Number (D911 ①); the patterns refuse longer integer parts. */
function exceeds(value: string, limit: string): boolean {
  const [integer = "", fraction = ""] = value.split(".");
  if (integer.length < limit.length) return false;
  return integer !== limit || /[1-9]/u.test(fraction);
}

export type ProductMixFieldCode =
  | "invalid_label"
  | "invalid_decimal"
  | "invalid_integer"
  | "too_large"
  | "too_small";
export type ProductMixIssueCode = ProductMixFieldCode | "products_out_of_range";
export interface ProductMixIssue {
  /** The product's row, from 1; absent for the whole-set fields and the product count. */
  readonly row?: number;
  /** Absent for `products_out_of_range`. */
  readonly field?: ProductMixField;
  readonly code: ProductMixIssueCode;
}

/** The problem with one field's text, or undefined when it is well-formed and in range. */
export function productMixFieldIssue(
  field: ProductMixField,
  value: unknown,
): ProductMixFieldCode | undefined {
  if (field === "label")
    return typeof value === "string" && value.trim() !== "" && value.length <= MAX_LABEL
      ? undefined
      : "invalid_label";
  const rule = rules[field];
  if (typeof value !== "string" || !rule.pattern.test(value))
    return field === "maxDemand" ? "invalid_integer" : "invalid_decimal";
  if (exceeds(value, rule.limit)) return "too_large";
  return !rule.zero && !/[1-9]/u.test(value) ? "too_small" : undefined;
}

/** Every field's problem, in the order of the form: the two whole-set fields, then each row. */
export function productMixFieldIssues(inputs: ProductMixInputs): ProductMixIssue[] {
  const whole = (["capacity", "fixedCosts"] as const).flatMap((field): ProductMixIssue[] => {
    const code = productMixFieldIssue(field, inputs[field]);
    return code ? [{ field, code }] : [];
  });
  const rows = inputs.products.flatMap((product, index) =>
    productMixProductFields.flatMap((field): ProductMixIssue[] => {
      const code = productMixFieldIssue(field, product[field]);
      return code ? [{ row: index + 1, field, code }] : [];
    }),
  );
  return [...whole, ...rows];
}

/** The field problems, then the 1..8 product count. Only the calculation runs the count rule. */
export function productMixIssues(inputs: ProductMixInputs): ProductMixIssue[] {
  const count = inputs.products.length;
  const outOfRange = count < 1 || count > PRODUCT_MIX_MAX_PRODUCTS;
  const issues = productMixFieldIssues(inputs);
  return outOfRange ? [...issues, { code: "products_out_of_range" }] : issues;
}

const text = z.string().max(40);
/** `.length` counts UTF-16 units; Zod's `max` counts code points, so it cannot hold this cap. */
const label = z.string().refine((value) => value.length <= MAX_LABEL, "invalid_label");
const product = z.strictObject({
  label,
  unitPrice: text,
  unitVariableCost: text,
  resourcePerUnit: text,
  maxDemand: text,
});
/**
 * Exactly these fields, each by the rule above; the 1..8 product count is the calculation's
 * (D993). A `result` sent along is an unknown key and fails.
 */
export const productMixInputSchema = z
  .strictObject({
    products: z.array(product).max(MAX_SENT_PRODUCTS),
    capacity: text,
    fixedCosts: text,
  })
  .superRefine((inputs, context) => {
    for (const { row, field = "", code } of productMixFieldIssues(inputs))
      context.addIssue({
        code: "custom",
        path: row === undefined ? [field] : ["products", row - 1, field],
        message: code,
      });
  });

export type ProductMixResult =
  | ProductMixFigures
  | { readonly status: "invalid"; readonly issues: readonly ProductMixIssue[] };

/** MA-12's plan by contribution per hour, its contrast by unit contribution, or the problems. */
export function calculateProductMix(inputs: ProductMixInputs): ProductMixResult {
  const issues = productMixIssues(inputs);
  return issues.length ? { status: "invalid", issues } : productMixFigures(inputs);
}

/**
 * AUDIT-02 (D1144): the one place MA-12's contrast claim is decided; the page and ✦ both read it.
 * - `rankingNotOptimal` → page `productMix.notOptimal`; ✦ demo "with whole units the ranking is
 *   not always optimal".
 */
export interface ProductMixClaims {
  /** The plan by unit contribution earns more than the plan by contribution per hour. */
  readonly rankingNotOptimal: boolean;
  /**
   * AUDIT-12 (D1161) MA12-2: among the products with `negativeMargin` (a unit contribution not
   * positive), whether it is exactly zero, below zero or both → ✦ demo `zeroOnly` "producing them
   * would not change profit", `both` "zero changes nothing, below zero reduces profit".
   */
  readonly notPositiveMargins: "none" | "zeroOnly" | "negativeOnly" | "both";
}

/**
 * The difference and unit contributions are whole numbers of cents, so their shown figures are exact.
 * A unit contribution below zero always has `negativeMargin`, so only the zero case checks it.
 */
export function productMixClaims(result: ProductMixFigures): ProductMixClaims {
  const unitCents = (product: ProductMixProductShown) => hundredths(product.unitContribution);
  const zero = result.products.some(
    (product) => product.negativeMargin && unitCents(product) === 0n,
  );
  const negative = result.products.some((product) => unitCents(product) < 0n);
  return {
    rankingNotOptimal: hundredths(result.byUnitContribution.difference) < 0n,
    notPositiveMargins: zero
      ? negative
        ? "both"
        : "zeroOnly"
      : negative
        ? "negativeOnly"
        : "none",
  };
}

export type {
  ProductMixByUnitContribution,
  ProductMixFigures,
  ProductMixProductShown,
  ProductMixTotals,
} from "./product-mix-plan.ts";
