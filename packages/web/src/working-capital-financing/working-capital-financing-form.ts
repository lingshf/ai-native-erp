import {
  calculateWorkingCapitalFinancing,
  type WorkingCapitalFinancingField,
  type WorkingCapitalFinancingFieldCode,
  type WorkingCapitalFinancingFieldIssue,
  type WorkingCapitalFinancingInput,
  workingCapitalFinancingFieldIssues,
  workingCapitalFinancingFieldText,
  workingCapitalFinancingFields,
} from "@erp/core/contracts/working-capital-financing";

// FAMA-91 (D1341): MA-42's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the six fields as typed,
// trimmed.

export type WorkingCapitalFinancingForm = WorkingCapitalFinancingInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  workingCapitalFinancingFields.map((field) => [field, ""]),
) as WorkingCapitalFinancingForm;

/** Teaching sample MA-42 (FAMA-91), the same values as `@erp/core/textbook` `ma42Inputs`. */
export const ma42Form: WorkingCapitalFinancingForm = {
  longTermAssets: "5000000",
  stableCurrentAssets: "2000000",
  volatileCurrentAssets: "3000000",
  equity: "4000000",
  longTermDebt: "2500000",
  operatingCurrentLiabilities: "1000000",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<
  WorkingCapitalFinancingField,
  WorkingCapitalFinancingFieldCode
>;

const byField = (issues: readonly WorkingCapitalFinancingFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: WorkingCapitalFinancingInput) =>
  byField(workingCapitalFinancingFieldIssues(input));

/**
 * One field as the stale rule sees it: whether the core accepts it on its own and its normalised
 * value. Text the format rule refuses stays as typed, so "5000000.00", "05000000" and "5000000"
 * are one long-term asset figure while "4,000,000" is not an equity.
 */
function fieldState(value: string, code?: WorkingCapitalFinancingFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, workingCapitalFinancingFieldText(value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(
  company: string,
  input: WorkingCapitalFinancingInput,
  codes: FieldCodes,
) {
  const states = workingCapitalFinancingFields.map((field) =>
    fieldState(input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: WorkingCapitalFinancingForm) {
  const calculated = calculateWorkingCapitalFinancing(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
