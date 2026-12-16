import {
  type ErrorCorrectionField,
  type ErrorCorrectionFieldCode,
  type ErrorCorrectionInput,
  calculateErrorCorrection,
  errorCorrectionFieldIssues,
  errorCorrectionFieldText,
  errorCorrectionFields,
} from "@erp/core/contracts/error-correction";

// FAMA-67 (D1263): FA-35's form and what the page derives from it without React: the business key
// and the issues by field. The form is the core's input itself: the materiality as chosen and
// the four numbers as typed, trimmed.

export type ErrorCorrectionForm = ErrorCorrectionInput;

/** A new page: the materiality unchosen and every number empty. */
export const emptyForm = Object.fromEntries(
  errorCorrectionFields.map((field) => [field, ""]),
) as ErrorCorrectionForm;

/** Teaching sample FA-35 (FAMA-67), the same values as `@erp/core/textbook` `fa35Inputs`. */
export const fa35Form: ErrorCorrectionForm = {
  material: "yes",
  recordedExpense: "0.00",
  correctExpense: "500000.00",
  taxRate: "25.00",
  reserveRate: "10.00",
};

/**
 * One field as the stale rule sees it (D1263 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "500000.001" differs from
 * "500000" while "500000.0" and "0500000" are one value.
 */
function fieldState(field: ErrorCorrectionField, value: string, code?: ErrorCorrectionFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, errorCorrectionFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, input: ErrorCorrectionInput): string {
  const codes = new Map(errorCorrectionFieldIssues(input).map(({ field, code }) => [field, code]));
  const states = errorCorrectionFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — and each
 * field's problem. An empty field or unchosen materiality is not marked, it only hides the result.
 */
export function issuesByField(form: ErrorCorrectionForm) {
  const calculated = calculateErrorCorrection(form);
  const issues = new Map<ErrorCorrectionField, ErrorCorrectionFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { field, code } of calculated.issues) {
    if (code !== "required") issues.set(field, code);
  }
  return { calculated, issues };
}
