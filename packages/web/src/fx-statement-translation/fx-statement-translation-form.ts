import {
  type FxStatementTranslationField,
  type FxStatementTranslationFieldCode,
  type FxStatementTranslationInput,
  calculateFxStatementTranslation,
  fxStatementTranslationFieldIssues,
  fxStatementTranslationFieldUnits,
  fxStatementTranslationFields,
} from "@erp/core/contracts/fx-statement-translation";

// FAMA-63 (D1251): FA-32's form and what the page derives from it without React: the business key
// and the issues by field. The form is the core's input itself: the nine fields as typed, trimmed.

export type FxStatementTranslationForm = FxStatementTranslationInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  fxStatementTranslationFields.map((field) => [field, ""]),
) as FxStatementTranslationForm;

/** Teaching sample FA-32 (FAMA-63), the same numbers as `@erp/core/textbook` `fa32Inputs`. */
export const fa32Form: FxStatementTranslationForm = {
  totalAssets: "2000000.00",
  totalLiabilities: "800000.00",
  paidInCapital: "1000000.00",
  netProfit: "150000.00",
  openingRetainedEarnings: "345000.00",
  openingTranslationDifference: "152500.00",
  closingRate: "7.1000",
  capitalRate: "6.8000",
  averageRate: "7.0500",
};

/**
 * One field as the stale rule sees it (D1251 a′): whether the core accepts it on its own and its
 * value in whole units. Text the format rule refuses stays as typed, so a closing rate of
 * "7.10000" differs from "7.1" while "7.1000" and "07.1" are one value.
 */
function fieldState(
  field: FxStatementTranslationField,
  value: string,
  code?: FxStatementTranslationFieldCode,
) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, `${fxStatementTranslationFieldUnits(field, value)}`] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, input: FxStatementTranslationInput): string {
  const codes = new Map(
    fxStatementTranslationFieldIssues(input).map(({ field, code }) => [field, code]),
  );
  const states = fxStatementTranslationFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — and each
 * field's problem. An empty field is not marked, it only keeps the result hidden.
 */
export function issuesByField(form: FxStatementTranslationForm) {
  const calculated = calculateFxStatementTranslation(form);
  const issues = new Map<FxStatementTranslationField, FxStatementTranslationFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { field, code } of calculated.issues) {
    if (code !== "required") issues.set(field, code);
  }
  return { calculated, issues };
}
