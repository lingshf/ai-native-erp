import {
  calculateShortTermFinancing,
  type ShortTermFinancingField,
  type ShortTermFinancingFieldCode,
  type ShortTermFinancingFieldIssue,
  type ShortTermFinancingInput,
  shortTermFinancingFieldIssues,
  shortTermFinancingFields,
  shortTermFinancingFieldText,
} from "@erp/core/contracts/short-term-financing";

// FAMA-81 (D1319): MA-37's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the three rates and two day
// counts as typed, trimmed.

export type ShortTermFinancingForm = ShortTermFinancingInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  shortTermFinancingFields.map((field) => [field, ""]),
) as ShortTermFinancingForm;

/** Teaching sample MA-37 (FAMA-81), the same values as `@erp/core/textbook` `ma37Inputs`. */
export const ma37Form: ShortTermFinancingForm = {
  discountRate: "2.00",
  discountDays: "10",
  creditDays: "30",
  loanRate: "12.00",
  compensatingBalance: "20.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<ShortTermFinancingField, ShortTermFinancingFieldCode>;

const byField = (issues: readonly ShortTermFinancingFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: ShortTermFinancingInput) =>
  byField(shortTermFinancingFieldIssues(input));

/**
 * One field as the stale rule sees it (D1319 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "12.001" differs from "12"
 * while "12.0", "012" and "12" are one rate, and "030" and "30" one day count.
 */
function fieldState(
  field: ShortTermFinancingField,
  value: string,
  code?: ShortTermFinancingFieldCode,
) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, shortTermFinancingFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: ShortTermFinancingInput, codes: FieldCodes) {
  const states = shortTermFinancingFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: ShortTermFinancingForm) {
  const calculated = calculateShortTermFinancing(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
