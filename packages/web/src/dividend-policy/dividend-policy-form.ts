import {
  type DividendPolicyField,
  type DividendPolicyFieldCode,
  type DividendPolicyInput,
  calculateDividendPolicy,
  dividendPolicyFieldIssues,
  dividendPolicyFieldText,
  dividendPolicyFields,
} from "@erp/core/contracts/dividend-policy";

// FAMA-68 (D1265): MA-28's form and what the page derives from it without React: the business key
// and the issues by field. The form is the core's input itself: the four numbers as typed, trimmed.

export type DividendPolicyForm = DividendPolicyInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  dividendPolicyFields.map((field) => [field, ""]),
) as DividendPolicyForm;

/** Teaching sample MA-28 (FAMA-68), the same values as `@erp/core/textbook` `ma28Inputs`. */
export const ma28Form: DividendPolicyForm = {
  netIncome: "2000000.00",
  investmentRequirement: "1800000.00",
  targetEquityRatio: "60.00",
  payoutRatio: "40.00",
};

/**
 * One field as the stale rule sees it (D1265 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "2000000.001" differs from
 * "2000000" while "2000000.0" and "02000000" are one value.
 */
function fieldState(value: string, code?: DividendPolicyFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, dividendPolicyFieldText(value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, input: DividendPolicyInput): string {
  const codes = new Map(dividendPolicyFieldIssues(input).map(({ field, code }) => [field, code]));
  const states = dividendPolicyFields.map((field) =>
    fieldState(input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — and each
 * field's problem. An empty field is not marked, it only hides the result.
 */
export function issuesByField(form: DividendPolicyForm) {
  const calculated = calculateDividendPolicy(form);
  const issues = new Map<DividendPolicyField, DividendPolicyFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { field, code } of calculated.issues) {
    if (code !== "required") issues.set(field, code);
  }
  return { calculated, issues };
}
