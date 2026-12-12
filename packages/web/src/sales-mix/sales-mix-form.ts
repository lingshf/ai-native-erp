import {
  calculateSalesMix,
  MAX_PRODUCTS,
  MIN_PRODUCTS,
  type SalesMixFieldCode,
  type SalesMixInput,
  type SalesMixProduct,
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

/** "5", "5.0" and "5.00" as one amount in hundredths; else as typed. */
function hundredths(value: string) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/u.exec(value);
  if (!match) return value;
  const [, units = "0", fraction = ""] = match;
  return `${BigInt(units) * 100n + BigInt(fraction.padEnd(2, "0"))}`;
}

/**
 * The business key (S59 rule 11): the company and every input normalised — amounts in
 * hundredths, mix counts as typed (the rule allows only one spelling of each whole number), the
 * target in hundredths or null, products in input order. It never calls the calculation.
 */
export function businessKey(company: string, input: SalesMixInput): string {
  const product = (row: SalesMixProduct) => [
    hundredths(row.price),
    hundredths(row.variableCost),
    row.mix,
  ];
  return `${company} ${JSON.stringify([
    input.products.map(product),
    hundredths(input.fixedCosts),
    input.targetProfit === null ? null : hundredths(input.targetProfit),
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
