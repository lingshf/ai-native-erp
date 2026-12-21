import {
  calculateLessorLease,
  type LessorLeaseField,
  type LessorLeaseFieldCode,
  type LessorLeaseFieldIssue,
  type LessorLeaseInput,
  lessorLeaseFieldIssues,
  lessorLeaseFields,
  lessorLeaseFieldText,
} from "@erp/core/contracts/lessor-lease";

// FAMA-75 (D1309): FA-38's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the five numbers as typed,
// trimmed.

export type LessorLeaseForm = LessorLeaseInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  lessorLeaseFields.map((field) => [field, ""]),
) as LessorLeaseForm;

/** Teaching sample FA-38 (FAMA-75), the same values as `@erp/core/textbook` `fa38Inputs`. */
export const fa38Form: LessorLeaseForm = {
  rent: "100000.00",
  periods: "5",
  ratePercent: "6.00",
  unguaranteedResidual: "20000.00",
  usefulLife: "6",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<LessorLeaseField, LessorLeaseFieldCode>;

const byField = (issues: readonly LessorLeaseFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: LessorLeaseInput) => byField(lessorLeaseFieldIssues(input));

/**
 * One field as the stale rule sees it (D1309 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "6.001" differs from "6"
 * while "6.0", "06" and "6" are one rate, and periods "05" and "5" are one term.
 */
function fieldState(field: LessorLeaseField, value: string, code?: LessorLeaseFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, lessorLeaseFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: LessorLeaseInput, codes: FieldCodes) {
  const states = lessorLeaseFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: LessorLeaseForm) {
  const calculated = calculateLessorLease(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
