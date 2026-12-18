import {
  type AccountingPolicyChangeField,
  type AccountingPolicyChangeFieldCode,
  type AccountingPolicyChangeFieldIssue,
  type AccountingPolicyChangeInput,
  accountingPolicyChangeFieldIssues,
  accountingPolicyChangeFields,
  accountingPolicyChangeFieldText,
  calculateAccountingPolicyChange,
} from "@erp/core/contracts/accounting-policy-change";

// FAMA-69 (D1271): FA-36's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the practicability as chosen
// and the five numbers as typed, trimmed.

export type AccountingPolicyChangeForm = AccountingPolicyChangeInput;

/** A new page: the practicability unchosen and every number empty. */
export const emptyForm = Object.fromEntries(
  accountingPolicyChangeFields.map((field) => [field, ""]),
) as AccountingPolicyChangeForm;

/** Teaching sample FA-36 (FAMA-69), the same values as `@erp/core/textbook` `fa36Inputs`. */
export const fa36Form: AccountingPolicyChangeForm = {
  practicable: "yes",
  earlierDifference: "700000.00",
  priorDifference: "500000.00",
  currentDifference: "200000.00",
  taxRate: "25.00",
  reserveRate: "10.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<AccountingPolicyChangeField, AccountingPolicyChangeFieldCode>;

const byField = (issues: readonly AccountingPolicyChangeFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: AccountingPolicyChangeInput) =>
  byField(accountingPolicyChangeFieldIssues(input));

/**
 * One field as the stale rule sees it (D1271 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "700000.001" differs from
 * "700000" while "700000.0", "0700000" are one value and "-0" is "0".
 */
function fieldState(
  field: AccountingPolicyChangeField,
  value: string,
  code?: AccountingPolicyChangeFieldCode,
) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, accountingPolicyChangeFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(
  company: string,
  input: AccountingPolicyChangeInput,
  codes: FieldCodes,
): string {
  const states = accountingPolicyChangeFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field or unchosen
 * practicability is not marked, it only hides the result.
 */
export function issuesByField(form: AccountingPolicyChangeForm) {
  const calculated = calculateAccountingPolicyChange(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
