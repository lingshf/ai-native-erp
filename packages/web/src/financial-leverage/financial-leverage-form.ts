import {
  calculateFinancialLeverage,
  type FinancialLeverageField,
  type FinancialLeverageFieldCode,
  type FinancialLeverageInput,
  financialLeverageFieldIssues,
  financialLeverageFieldUnits,
  financialLeverageFields,
} from "@erp/core/contracts/financial-leverage";

// FAMA-65 (D1258): MA-27's form and what the page derives from it without React: the business key
// and the issues by field. The form is the core's input itself: the eight fields as typed, trimmed.

export type FinancialLeverageForm = FinancialLeverageInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  financialLeverageFields.map((field) => [field, ""]),
) as FinancialLeverageForm;

/** Teaching sample MA-27 (FAMA-65), the same numbers as `@erp/core/textbook` `ma27Inputs`. */
export const ma27Form: FinancialLeverageForm = {
  contributionMargin: "3000000.00",
  fixedOperatingCost: "1400000.00",
  existingInterest: "200000.00",
  preferredDividend: "75000.00",
  taxRate: "25.00",
  existingShares: "1000000",
  newShares: "200000",
  newInterest: "200000.00",
};

/**
 * One field as the stale rule sees it (D1258 a′): whether the core accepts it on its own and its
 * value in its units. Text the format rule refuses stays as typed, so "1400000.001" differs from
 * "1400000" while "1400000.0" and "01400000" are one value, as are "1000000" and "01000000".
 */
function fieldState(
  field: FinancialLeverageField,
  value: string,
  code?: FinancialLeverageFieldCode,
) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, `${financialLeverageFieldUnits(field, value)}`] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, input: FinancialLeverageInput): string {
  const codes = new Map(
    financialLeverageFieldIssues(input).map(({ field, code }) => [field, code]),
  );
  const states = financialLeverageFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — and each
 * field's problem. An empty field is not marked, it only keeps the result hidden.
 */
export function issuesByField(form: FinancialLeverageForm) {
  const calculated = calculateFinancialLeverage(form);
  const issues = new Map<FinancialLeverageField, FinancialLeverageFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { field, code } of calculated.issues) {
    if (code !== "required") issues.set(field, code);
  }
  return { calculated, issues };
}
