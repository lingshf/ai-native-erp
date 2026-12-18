import {
  type FxStatementTranslationField,
  type FxStatementTranslationFieldCode,
  type FxStatementTranslationFieldIssue,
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
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<FxStatementTranslationField, FxStatementTranslationFieldCode>;

const byField = (issues: readonly FxStatementTranslationFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: FxStatementTranslationInput) =>
  byField(fxStatementTranslationFieldIssues(input));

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
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(
  company: string,
  input: FxStatementTranslationInput,
  codes: FieldCodes,
): string {
  const states = fxStatementTranslationFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * keeps the result hidden.
 */
export function issuesByField(form: FxStatementTranslationForm) {
  const calculated = calculateFxStatementTranslation(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
