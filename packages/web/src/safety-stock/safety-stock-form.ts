import {
  calculateSafetyStock,
  type SafetyStockField,
  type SafetyStockFieldCode,
  type SafetyStockFieldIssue,
  type SafetyStockInput,
  safetyStockFieldIssues,
  safetyStockFieldText,
  safetyStockFields,
} from "@erp/core/contracts/safety-stock";

// FAMA-93 (D1348): MA-43's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the thirteen fields as typed,
// trimmed.

export type SafetyStockForm = SafetyStockInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  safetyStockFields.map((field) => [field, ""]),
) as SafetyStockForm;

/** Teaching sample MA-43 (FAMA-93), the same values as `@erp/core/textbook` `ma43Inputs`. */
export const ma43Form: SafetyStockForm = {
  ordersPerYear: "12",
  stockoutCostPerUnit: "4",
  carryingCostPerUnit: "3",
  demand1: "80",
  probability1: "5",
  demand2: "90",
  probability2: "20",
  demand3: "100",
  probability3: "50",
  demand4: "110",
  probability4: "20",
  demand5: "120",
  probability5: "5",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<SafetyStockField, SafetyStockFieldCode>;

const byField = (issues: readonly SafetyStockFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: SafetyStockInput) => byField(safetyStockFieldIssues(input));

/**
 * One field as the stale rule sees it: whether the core accepts it on its own and its normalised
 * value. Text the format rule refuses stays as typed, so "080" and "80" are one demand level
 * while "80.0" is not.
 */
function fieldState(field: SafetyStockField, value: string, code?: SafetyStockFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, safetyStockFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: SafetyStockInput, codes: FieldCodes) {
  const states = safetyStockFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: SafetyStockForm) {
  const calculated = calculateSafetyStock(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
