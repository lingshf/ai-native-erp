import {
  calculateOptionValuation,
  type OptionValuationField,
  type OptionValuationFieldCode,
  type OptionValuationFieldIssue,
  type OptionValuationInput,
  optionValuationFieldIssues,
  optionValuationFields,
  optionValuationFieldText,
} from "@erp/core/contracts/option-valuation";

// FAMA-78 (D1312): MA-35's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the five numbers as typed,
// trimmed.

export type OptionValuationForm = OptionValuationInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  optionValuationFields.map((field) => [field, ""]),
) as OptionValuationForm;

/** Teaching sample MA-35 (FAMA-78), the same values as `@erp/core/textbook` `ma35Inputs`. */
export const ma35Form: OptionValuationForm = {
  stockPrice: "60.00",
  upMove: "25.00",
  downMove: "20.00",
  strikePrice: "62.00",
  riskFreeRate: "3.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<OptionValuationField, OptionValuationFieldCode>;

const byField = (issues: readonly OptionValuationFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: OptionValuationInput) =>
  byField(optionValuationFieldIssues(input));

/**
 * One field as the stale rule sees it (D1312 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "3.001" differs from "3"
 * while "3.0", "03" and "3" are one rate.
 */
function fieldState(field: OptionValuationField, value: string, code?: OptionValuationFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, optionValuationFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: OptionValuationInput, codes: FieldCodes) {
  const states = optionValuationFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: OptionValuationForm) {
  const calculated = calculateOptionValuation(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
