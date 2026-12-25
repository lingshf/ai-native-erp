import {
  SIGNIFICANT_FINANCING_DEFAULT_TIMING,
  type SignificantFinancingField,
  type SignificantFinancingFieldCode,
  type SignificantFinancingFieldIssue,
  type SignificantFinancingInput,
  calculateSignificantFinancing,
  significantFinancingFieldIssues,
  significantFinancingFieldText,
  significantFinancingFields,
} from "@erp/core/contracts/significant-financing";

// FAMA-98 (D1364): FA-48's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the payment timing and the
// three values as typed, trimmed.

export type SignificantFinancingForm = SignificantFinancingInput;

/** A new page: deferred payment chosen, every number empty, keys in Tab order. */
export const emptyForm: SignificantFinancingForm = {
  timing: SIGNIFICANT_FINANCING_DEFAULT_TIMING,
  consideration: "",
  years: "",
  discountRate: "",
};

/** Teaching sample FA-48 (FAMA-98), the same values as `@erp/core/textbook` `fa48Inputs`. */
export const fa48Form: SignificantFinancingForm = {
  timing: "deferred",
  consideration: "1210000",
  years: "2",
  discountRate: "10",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<SignificantFinancingField, SignificantFinancingFieldCode>;

const byField = (issues: readonly SignificantFinancingFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: SignificantFinancingInput) =>
  byField(significantFinancingFieldIssues(input));

/**
 * One field as the stale rule sees it: whether the core accepts it on its own and its normalised
 * value. The timing is one of two exact values; text the number rules refuse stays as typed, so
 * "1,000" differs from "1000" while "1000", "1000.00" and "01000" are one amount.
 */
function fieldState(
  input: SignificantFinancingInput,
  field: SignificantFinancingField,
  codes: FieldCodes,
) {
  const value = input[field] ?? "";
  const code = codes.get(field);
  if (code === "required" || code === "invalid") return [false, value] as const;
  if (field === "timing") return [true, value] as const;
  return [code === undefined, significantFinancingFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * value's validity or its normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: SignificantFinancingInput, codes: FieldCodes) {
  const states = significantFinancingFields.map((field) => fieldState(input, field, codes));
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: SignificantFinancingForm) {
  const calculated = calculateSignificantFinancing(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
