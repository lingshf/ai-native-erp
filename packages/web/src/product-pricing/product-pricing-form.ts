import {
  calculateProductPricing,
  type ProductPricingField,
  type ProductPricingFieldCode,
  type ProductPricingFieldIssue,
  type ProductPricingInput,
  productPricingFieldIssues,
  productPricingFields,
  productPricingFieldText,
} from "@erp/core/contracts/product-pricing";

// FAMA-76 (D1310): MA-33's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the nine numbers as typed,
// trimmed.

export type ProductPricingForm = ProductPricingInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  productPricingFields.map((field) => [field, ""]),
) as ProductPricingForm;

/** Teaching sample MA-33 (FAMA-76), the same values as `@erp/core/textbook` `ma33Inputs`. */
export const ma33Form: ProductPricingForm = {
  directMaterials: "60.00",
  directLabour: "30.00",
  variableOverhead: "10.00",
  fixedOverhead: "400000.00",
  quantity: "10000",
  fullCostMarkup: "30.00",
  variableCostMarkup: "70.00",
  targetPrice: "175.00",
  targetMargin: "25.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<ProductPricingField, ProductPricingFieldCode>;

const byField = (issues: readonly ProductPricingFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: ProductPricingInput) => byField(productPricingFieldIssues(input));

/**
 * One field as the stale rule sees it (D1310 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "30.001" differs from "30"
 * while "30.0", "030" and "30" are one rate and "010000" is 10,000 units.
 */
function fieldState(field: ProductPricingField, value: string, code?: ProductPricingFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, productPricingFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: ProductPricingInput, codes: FieldCodes) {
  const states = productPricingFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: ProductPricingForm) {
  const calculated = calculateProductPricing(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
