import {
  type BondValuationField,
  type BondValuationFieldCode,
  type BondValuationFieldIssue,
  type BondValuationInput,
  bondValuationFieldIssues,
  bondValuationFields,
  bondValuationFieldText,
  calculateBondValuation,
} from "@erp/core/contracts/bond-valuation";

// FAMA-71 (D1285): MA-30's form and what the page derives from it without React: the business key
// and the issues by field. The form is the core's input itself: the five numbers as typed, trimmed.

export type BondValuationForm = BondValuationInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  bondValuationFields.map((field) => [field, ""]),
) as BondValuationForm;

/** Teaching sample MA-30 (FAMA-71), the same values as `@erp/core/textbook` `ma30Inputs`. */
export const ma30Form: BondValuationForm = {
  faceValue: "1000.00",
  couponRate: "8.00",
  discountRate: "10.00",
  years: "5",
  price: "920.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<BondValuationField, BondValuationFieldCode>;

const byField = (issues: readonly BondValuationFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: BondValuationInput) => byField(bondValuationFieldIssues(input));

/**
 * One field as the stale rule sees it (D1285 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "5.0" differs from "5" while
 * "05" and "5" are one term and "-0" is "0".
 */
function fieldState(field: BondValuationField, value: string, code?: BondValuationFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, bondValuationFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: BondValuationInput, codes: FieldCodes) {
  const states = bondValuationFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: BondValuationForm) {
  const calculated = calculateBondValuation(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
