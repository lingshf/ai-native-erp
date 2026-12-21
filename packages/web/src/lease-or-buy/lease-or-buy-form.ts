import {
  calculateLeaseOrBuy,
  type LeaseOrBuyField,
  type LeaseOrBuyFieldCode,
  type LeaseOrBuyFieldIssue,
  type LeaseOrBuyInput,
  leaseOrBuyFieldIssues,
  leaseOrBuyFields,
  leaseOrBuyFieldText,
} from "@erp/core/contracts/lease-or-buy";

// FAMA-77 (D1311): MA-34's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the eight numbers as typed,
// trimmed.

export type LeaseOrBuyForm = LeaseOrBuyInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  leaseOrBuyFields.map((field) => [field, ""]),
) as LeaseOrBuyForm;

/** Teaching sample MA-34 (FAMA-77), the same values as `@erp/core/textbook` `ma34Inputs`. */
export const ma34Form: LeaseOrBuyForm = {
  purchaseCost: "1200000.00",
  taxLife: "8",
  leaseTerm: "6",
  annualRent: "230000.00",
  residualProceeds: "200000.00",
  taxRate: "25.00",
  borrowingRate: "8.00",
  residualRate: "12.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<LeaseOrBuyField, LeaseOrBuyFieldCode>;

const byField = (issues: readonly LeaseOrBuyFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: LeaseOrBuyInput) => byField(leaseOrBuyFieldIssues(input));

/**
 * One field as the stale rule sees it (D1311 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "25.001" differs from "25"
 * while "25.0", "025" and "25" are one rate, and lives "08" and "8" are one life.
 */
function fieldState(field: LeaseOrBuyField, value: string, code?: LeaseOrBuyFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, leaseOrBuyFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: LeaseOrBuyInput, codes: FieldCodes) {
  const states = leaseOrBuyFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: LeaseOrBuyForm) {
  const calculated = calculateLeaseOrBuy(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
