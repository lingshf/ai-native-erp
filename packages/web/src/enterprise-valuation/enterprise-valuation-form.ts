import {
  calculateEnterpriseValuation,
  type EnterpriseValuationField,
  type EnterpriseValuationFieldCode,
  type EnterpriseValuationFieldIssue,
  type EnterpriseValuationInput,
  enterpriseValuationFieldIssues,
  enterpriseValuationFields,
  enterpriseValuationFieldText,
} from "@erp/core/contracts/enterprise-valuation";

// FAMA-73 (D1299): MA-32's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the six numbers as typed,
// trimmed.

export type EnterpriseValuationForm = EnterpriseValuationInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  enterpriseValuationFields.map((field) => [field, ""]),
) as EnterpriseValuationForm;

/** Teaching sample MA-32 (FAMA-73), the same values as `@erp/core/textbook` `ma32Inputs`. */
export const ma32Form: EnterpriseValuationForm = {
  fcf1: "600.00",
  fcf2: "700.00",
  fcf3: "800.00",
  wacc: "10.00",
  growthRate: "5.00",
  netDebt: "3000.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<EnterpriseValuationField, EnterpriseValuationFieldCode>;

const byField = (issues: readonly EnterpriseValuationFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: EnterpriseValuationInput) =>
  byField(enterpriseValuationFieldIssues(input));

/**
 * One field as the stale rule sees it (D1299 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "10.001" differs from "10"
 * while "10.0", "010" and "10" are one rate and "-0" is "0".
 */
function fieldState(value: string, code?: EnterpriseValuationFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, enterpriseValuationFieldText(value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: EnterpriseValuationInput, codes: FieldCodes) {
  const states = enterpriseValuationFields.map((field) =>
    fieldState(input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: EnterpriseValuationForm) {
  const calculated = calculateEnterpriseValuation(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
