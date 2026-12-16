import {
  type HeldForSaleField,
  type HeldForSaleFieldCode,
  type HeldForSaleInput,
  calculateHeldForSale,
  heldForSaleFieldCents,
  heldForSaleFieldIssues,
  heldForSaleFields,
} from "@erp/core/contracts/held-for-sale";

// FAMA-64 (D1256): FA-33's form and what the page derives from it without React: the business key
// and the issues by field. The form is the core's input itself: the seven fields as typed, trimmed.

export type HeldForSaleForm = HeldForSaleInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  heldForSaleFields.map((field) => [field, ""]),
) as HeldForSaleForm;

/** Teaching sample FA-33 (FAMA-64), the same numbers as `@erp/core/textbook` `fa33Inputs`. */
export const fa33Form: HeldForSaleForm = {
  cost: "1000000.00",
  accumulatedDepreciation: "400000.00",
  priorImpairment: "50000.00",
  classificationFairValue: "520000.00",
  classificationCostsToSell: "20000.00",
  closingFairValue: "540000.00",
  closingCostsToSell: "15000.00",
};

/**
 * One field as the stale rule sees it (D1256 a′): whether the core accepts it on its own and its
 * value in cents. Text the format rule refuses stays as typed, so "540000.001" differs from
 * "540000" while "540000.0" and "0540000" are one value.
 */
function fieldState(value: string, code?: HeldForSaleFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, `${heldForSaleFieldCents(value)}`] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, input: HeldForSaleInput): string {
  const codes = new Map(heldForSaleFieldIssues(input).map(({ field, code }) => [field, code]));
  const states = heldForSaleFields.map((field) => fieldState(input[field] ?? "", codes.get(field)));
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — and each
 * field's problem. An empty field is not marked, it only keeps the result hidden.
 */
export function issuesByField(form: HeldForSaleForm) {
  const calculated = calculateHeldForSale(form);
  const issues = new Map<HeldForSaleField, HeldForSaleFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { field, code } of calculated.issues) {
    if (code !== "required") issues.set(field, code);
  }
  return { calculated, issues };
}
