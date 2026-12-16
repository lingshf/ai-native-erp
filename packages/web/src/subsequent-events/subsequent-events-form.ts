import {
  type SubsequentEventsField,
  type SubsequentEventsFieldCode,
  type SubsequentEventsInput,
  calculateSubsequentEvents,
  subsequentEventsFieldIssues,
  subsequentEventsFieldText,
  subsequentEventsFields,
} from "@erp/core/contracts/subsequent-events";

// FAMA-66 (D1261): FA-34's form and what the page derives from it without React: the business key
// and the issues by field. The form is the core's input itself: the condition as chosen and the
// four numbers as typed, trimmed.

export type SubsequentEventsForm = SubsequentEventsInput;

/** A new page: the condition unchosen and every number empty. */
export const emptyForm = Object.fromEntries(
  subsequentEventsFields.map((field) => [field, ""]),
) as SubsequentEventsForm;

/** Teaching sample FA-34 (FAMA-66), the same values as `@erp/core/textbook` `fa34Inputs`. */
export const fa34Form: SubsequentEventsForm = {
  conditionExisted: "yes",
  recognisedProvision: "800000.00",
  settlement: "1000000.00",
  taxRate: "25.00",
  reserveRate: "10.00",
};

/**
 * One field as the stale rule sees it (D1261 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "1000000.001" differs from
 * "1000000" while "1000000.0" and "01000000" are one value.
 */
function fieldState(field: SubsequentEventsField, value: string, code?: SubsequentEventsFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, subsequentEventsFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, input: SubsequentEventsInput): string {
  const codes = new Map(subsequentEventsFieldIssues(input).map(({ field, code }) => [field, code]));
  const states = subsequentEventsFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — and each
 * field's problem. An empty field or unchosen condition is not marked, it only hides the result.
 */
export function issuesByField(form: SubsequentEventsForm) {
  const calculated = calculateSubsequentEvents(form);
  const issues = new Map<SubsequentEventsField, SubsequentEventsFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { field, code } of calculated.issues) {
    if (code !== "required") issues.set(field, code);
  }
  return { calculated, issues };
}
