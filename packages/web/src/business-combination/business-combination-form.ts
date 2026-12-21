import {
  type BusinessCombinationField,
  type BusinessCombinationFieldCode,
  type BusinessCombinationFieldIssue,
  type BusinessCombinationInput,
  businessCombinationFieldIssues,
  businessCombinationFields,
  businessCombinationFieldText,
  calculateBusinessCombination,
} from "@erp/core/contracts/business-combination";

// FAMA-79 (D1315): FA-39's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the combination type as
// chosen and the five numbers as typed, trimmed.

export type BusinessCombinationForm = BusinessCombinationInput;

/** A new page: not under common control, every number empty. */
export const emptyForm: BusinessCombinationForm = {
  controlType: "nonCommon",
  consideration: "",
  sharePercent: "",
  bookNetAssets: "",
  fairNetAssets: "",
  sharePremium: "",
};

/** Teaching sample FA-39 (FAMA-79), the same values as `@erp/core/textbook` `fa39Inputs`. */
export const fa39Form: BusinessCombinationForm = {
  controlType: "nonCommon",
  consideration: "9000000.00",
  sharePercent: "80.00",
  bookNetAssets: "8000000.00",
  fairNetAssets: "10000000.00",
  sharePremium: "500000.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<BusinessCombinationField, BusinessCombinationFieldCode>;

const byField = (issues: readonly BusinessCombinationFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: BusinessCombinationInput) =>
  byField(businessCombinationFieldIssues(input));

/**
 * One field as the stale rule sees it (D1315 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "80.001" differs from "80"
 * while "80.0", "080" and "80" are one share.
 */
function fieldState(
  field: BusinessCombinationField,
  value: string,
  code?: BusinessCombinationFieldCode,
) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, businessCombinationFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if the
 * type or a number's validity or normalised value changes. It takes the input's `codes` already
 * found (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: BusinessCombinationInput, codes: FieldCodes) {
  const states = businessCombinationFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: BusinessCombinationForm) {
  const calculated = calculateBusinessCombination(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
