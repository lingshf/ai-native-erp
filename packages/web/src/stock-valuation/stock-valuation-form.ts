import {
  calculateStockValuation,
  type StockValuationField,
  type StockValuationFieldCode,
  type StockValuationFieldIssue,
  type StockValuationInput,
  stockValuationFieldIssues,
  stockValuationFields,
  stockValuationFieldText,
} from "@erp/core/contracts/stock-valuation";

// FAMA-72 (D1290): MA-31's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the four numbers as typed,
// trimmed.

export type StockValuationForm = StockValuationInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  stockValuationFields.map((field) => [field, ""]),
) as StockValuationForm;

/** Teaching sample MA-31 (FAMA-72), the same values as `@erp/core/textbook` `ma31Inputs`. */
export const ma31Form: StockValuationForm = {
  dividend: "2.00",
  growthRate: "5.00",
  requiredReturn: "10.00",
  price: "40.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<StockValuationField, StockValuationFieldCode>;

const byField = (issues: readonly StockValuationFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: StockValuationInput) => byField(stockValuationFieldIssues(input));

/**
 * One field as the stale rule sees it (D1290 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "5.001" differs from "5"
 * while "5.0", "05" and "5" are one rate and "-0" is "0".
 */
function fieldState(value: string, code?: StockValuationFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, stockValuationFieldText(value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: StockValuationInput, codes: FieldCodes) {
  const states = stockValuationFields.map((field) =>
    fieldState(input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: StockValuationForm) {
  const calculated = calculateStockValuation(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
