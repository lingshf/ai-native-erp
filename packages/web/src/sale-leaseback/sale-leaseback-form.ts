import {
  calculateSaleLeaseback,
  SALE_LEASEBACK_DEFAULT_TRANSFER,
  type SaleLeasebackField,
  type SaleLeasebackFieldCode,
  type SaleLeasebackFieldIssue,
  type SaleLeasebackInput,
  saleLeasebackFieldIssues,
  saleLeasebackFieldText,
  saleLeasebackFields,
  saleLeasebackNumberFields,
} from "@erp/core/contracts/sale-leaseback";

// FAMA-88 (D1336): FA-43's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the choice and the six
// numbers as typed, trimmed.

export type SaleLeasebackForm = SaleLeasebackInput;

/** A new page: "属于销售" chosen (FA-30's default), every number empty. */
export const emptyForm = {
  transfer: SALE_LEASEBACK_DEFAULT_TRANSFER,
  ...Object.fromEntries(saleLeasebackNumberFields.map((field) => [field, ""])),
} as SaleLeasebackForm;

/** Teaching sample FA-43 (FAMA-88), the same values as `@erp/core/textbook` `fa43Inputs`. */
export const fa43Form: SaleLeasebackForm = {
  transfer: "sale",
  carryingAmount: "3000000.00",
  fairValue: "5000000.00",
  price: "5400000.00",
  annualRent: "480000.00",
  term: "10",
  discountRate: "5.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<SaleLeasebackField, SaleLeasebackFieldCode>;

const byField = (issues: readonly SaleLeasebackFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: SaleLeasebackInput) => byField(saleLeasebackFieldIssues(input));

/**
 * One field as the stale rule sees it (D1336 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "5400000.001" differs from
 * "5400000" while "5400000.0", "05400000" and "5400000" are one amount, as are "010" and "10".
 */
function fieldState(input: SaleLeasebackInput, field: SaleLeasebackField, codes: FieldCodes) {
  const value = input[field] ?? "";
  const code = codes.get(field);
  if (field === "transfer" || code === "required" || code === "invalid")
    return [code === undefined, value] as const;
  return [code === undefined, saleLeasebackFieldText(field, value)] as const;
}

/**
 * The business key: the company, the choice and each number's state, so an answer is stale if
 * and only if the choice, a value's validity or its normalised value changes. It takes the
 * input's `codes` already found (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: SaleLeasebackInput, codes: FieldCodes) {
  const states = saleLeasebackFields.map((field) => fieldState(input, field, codes));
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: SaleLeasebackForm) {
  const calculated = calculateSaleLeaseback(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
