import {
  calculateSalesMix,
  MAX_PRODUCTS,
  MIN_PRODUCTS,
  type SalesMixFieldCode,
  type SalesMixInput,
  type SalesMixProduct,
  salesMixFieldIssues,
} from "@erp/core/contracts/sales-mix";

// FAMA-53 (D1174): MA-22's form as the page holds it and what the page derives from it without
// React: the core input, the business key and the issues by path. Rows carry a key for React and
// the focus; the core input and the ✦ request have none. A blank target is sent as null. The
// field rules allow no leading zeros and at most 17 characters, so the core input is also what
// the wire accepts.

export type ProductRow = SalesMixProduct & { readonly id: number };
export interface SalesMixForm {
  readonly products: readonly ProductRow[];
  readonly fixedCosts: string;
  readonly targetProfit: string;
}
/** A form before its rows have keys: the empty page and the sample. */
export interface UnkeyedForm {
  readonly products: readonly SalesMixProduct[];
  readonly fixedCosts: string;
  readonly targetProfit: string;
}

export const rowBounds = { min: MIN_PRODUCTS, max: MAX_PRODUCTS } as const;
export const blankProduct: SalesMixProduct = { price: "", variableCost: "", mix: "" };

/** A new page: two empty products, no fixed costs and no target. */
export const emptyForm: UnkeyedForm = {
  products: [blankProduct, blankProduct],
  fixedCosts: "",
  targetProfit: "",
};

/** Teaching sample MA-22 (FAMA-53), the same numbers as `@erp/core/textbook` `ma22Inputs`. */
export const ma22Form: UnkeyedForm = {
  products: [
    { price: "100.00", variableCost: "60.00", mix: "2" },
    { price: "80.00", variableCost: "50.00", mix: "3" },
    { price: "50.00", variableCost: "35.00", mix: "5" },
  ],
  fixedCosts: "147000.00",
  targetProfit: "49000.00",
};

/** Exactly what the core and ✦ receive: no row keys, and null for a blank target. */
export function coreInput(form: SalesMixForm): SalesMixInput {
  return {
    products: form.products.map(({ price, variableCost, mix }) => ({ price, variableCost, mix })),
    fixedCosts: form.fixedCosts,
    targetProfit: form.targetProfit === "" ? null : form.targetProfit,
  };
}

/** A field that fails its rule, whatever its digits: "0147000.00" is not 147000.00 here. */
const INVALID = "invalid";

/** A valid amount ("5", "5.0", "-0.00") in integer cents; else as typed. */
function cents(value: string) {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/u.exec(value);
  if (!match) return value;
  const [, sign, units = "0", fraction = ""] = match;
  const amount = BigInt(units) * 100n + BigInt(fraction.padEnd(2, "0"));
  return `${sign ? -amount : amount}`;
}

/**
 * The business key (S59 rule 11; TL ruling on #938): the company and, for every field, `invalid`
 * when it fails its rule, else its normalised value — amounts in integer cents, mix counts as
 * typed (the rule allows only one spelling of each whole number), a blank target null —
 * products in input order. So an answer goes stale exactly when some field's validity or
 * normalised value changes. It reads the field rules, never the calculation.
 */
export function businessKey(company: string, input: SalesMixInput): string {
  const invalid = new Set(salesMixFieldIssues(input).map(({ path }) => path.join(".")));
  const field = (path: string, value: string, normalise: (value: string) => string) =>
    invalid.has(path) ? INVALID : normalise(value);
  const asTyped = (value: string) => value;
  const product = (row: SalesMixProduct, index: number) => [
    field(`products.${index}.price`, row.price, cents),
    field(`products.${index}.variableCost`, row.variableCost, cents),
    field(`products.${index}.mix`, row.mix, asTyped),
  ];
  return `${company} ${JSON.stringify([
    input.products.map(product),
    field("fixedCosts", input.fixedCosts, cents),
    input.targetProfit === null ? null : field("targetProfit", input.targetProfit, cents),
  ])}`;
}

/**
 * The core's result — computed here once per render, claims included (S62 rule 30) — and each
 * filled field's problem by its path, e.g. `products.2.mix` or `targetProfit`. An empty field is
 * not marked: it only keeps the result hidden.
 */
export function issuesByPath(input: SalesMixInput) {
  const calculated = calculateSalesMix(input);
  const issues = new Map<string, SalesMixFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues)
    if (code !== "required") issues.set(path.join("."), code);
  return { calculated, issues };
}
