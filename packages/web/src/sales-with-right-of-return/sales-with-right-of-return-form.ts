import {
  type SalesWithRightOfReturnField,
  type SalesWithRightOfReturnFieldCode,
  type SalesWithRightOfReturnFieldIssue,
  type SalesWithRightOfReturnInput,
  calculateSalesWithRightOfReturn,
  salesWithRightOfReturnFieldIssues,
  salesWithRightOfReturnFieldText,
  salesWithRightOfReturnFields,
} from "@erp/core/contracts/sales-with-right-of-return";

// FAMA-94 (D1352): FA-46's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the six values as typed,
// trimmed.

export type SalesWithRightOfReturnForm = SalesWithRightOfReturnInput;

/** A new page: every field empty, keys in Tab order. */
export const emptyForm = Object.fromEntries(
  salesWithRightOfReturnFields.map((field) => [field, ""]),
) as SalesWithRightOfReturnForm;

/** Teaching sample FA-46 (FAMA-94), the same values as `@erp/core/textbook` `fa46Inputs`. */
export const fa46Form: SalesWithRightOfReturnForm = {
  quantitySold: "5000",
  unitPrice: "500",
  unitCost: "400",
  expectedReturnRate: "20",
  revisedReturnRate: "15",
  unitsReturned: "600",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<SalesWithRightOfReturnField, SalesWithRightOfReturnFieldCode>;

const byField = (issues: readonly SalesWithRightOfReturnFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: SalesWithRightOfReturnInput) =>
  byField(salesWithRightOfReturnFieldIssues(input));

/**
 * One field as the stale rule sees it (D1352 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "5,00" differs from "500"
 * while "500", "500.00" and "0500" are one price, and "5000" and "05000" one count.
 */
function fieldState(
  input: SalesWithRightOfReturnInput,
  field: SalesWithRightOfReturnField,
  codes: FieldCodes,
) {
  const value = input[field] ?? "";
  const code = codes.get(field);
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, salesWithRightOfReturnFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * value's validity or its normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(
  company: string,
  input: SalesWithRightOfReturnInput,
  codes: FieldCodes,
) {
  const states = salesWithRightOfReturnFields.map((field) => fieldState(input, field, codes));
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: SalesWithRightOfReturnForm) {
  const calculated = calculateSalesWithRightOfReturn(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
