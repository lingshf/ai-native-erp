import {
  type CustomerLoyaltyPointsField,
  type CustomerLoyaltyPointsFieldCode,
  type CustomerLoyaltyPointsFieldIssue,
  type CustomerLoyaltyPointsInput,
  calculateCustomerLoyaltyPoints,
  customerLoyaltyPointsFieldIssues,
  customerLoyaltyPointsFieldText,
  customerLoyaltyPointsFields,
} from "@erp/core/contracts/customer-loyalty-points";

// FAMA-92 (D1347): FA-45's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the eight values as typed,
// trimmed.

export type CustomerLoyaltyPointsForm = CustomerLoyaltyPointsInput;

/** A new page: every field empty, keys in Tab order. */
export const emptyForm = Object.fromEntries(
  customerLoyaltyPointsFields.map((field) => [field, ""]),
) as CustomerLoyaltyPointsForm;

/** Teaching sample FA-45 (FAMA-92), the same values as `@erp/core/textbook` `fa45Inputs`. */
export const fa45Form: CustomerLoyaltyPointsForm = {
  contractPrice: "100000.00",
  goodsStandalonePrice: "100000.00",
  pointsGranted: "10000",
  pointValue: "1.00",
  expectedRedemptionRate: "95.00",
  pointsRedeemed: "4500",
  expectedTotalRedemption: "9500",
  priorPointsRevenue: "0.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<CustomerLoyaltyPointsField, CustomerLoyaltyPointsFieldCode>;

const byField = (issues: readonly CustomerLoyaltyPointsFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: CustomerLoyaltyPointsInput) =>
  byField(customerLoyaltyPointsFieldIssues(input));

/**
 * One field as the stale rule sees it (D1347 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "100,000" differs from
 * "100000" while "100000.00", "0100000" and "100000" are one amount, and "010000" and "10000"
 * one count.
 */
function fieldState(
  input: CustomerLoyaltyPointsInput,
  field: CustomerLoyaltyPointsField,
  codes: FieldCodes,
) {
  const value = input[field] ?? "";
  const code = codes.get(field);
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, customerLoyaltyPointsFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * value's validity or its normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: CustomerLoyaltyPointsInput, codes: FieldCodes) {
  const states = customerLoyaltyPointsFields.map((field) => fieldState(input, field, codes));
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: CustomerLoyaltyPointsForm) {
  const calculated = calculateCustomerLoyaltyPoints(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
