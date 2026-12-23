import {
  calculateFairValueMeasurement,
  type FairValueMeasurementField,
  type FairValueMeasurementFieldCode,
  type FairValueMeasurementFieldIssue,
  type FairValueMeasurementInput,
  fairValueMeasurementAmountFields,
  fairValueMeasurementFieldIssues,
  fairValueMeasurementFields,
  fairValueMeasurementFieldText,
} from "@erp/core/contracts/fair-value-measurement";

// FAMA-82 (D1321): FA-40's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the principal market as
// chosen and the six amounts as typed, trimmed.

export type FairValueMeasurementForm = FairValueMeasurementInput;

/** A new page: no principal market, every amount empty. */
export const emptyForm = {
  principalMarket: "none",
  ...Object.fromEntries(fairValueMeasurementAmountFields.map((field) => [field, ""])),
} as FairValueMeasurementForm;

/** Teaching sample FA-40 (FAMA-82), the same values as `@erp/core/textbook` `fa40Inputs`. */
export const fa40Form: FairValueMeasurementForm = {
  principalMarket: "none",
  priceA: "26.00",
  transactionCostA: "3.00",
  transportCostA: "2.00",
  priceB: "25.00",
  transactionCostB: "1.00",
  transportCostB: "2.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<FairValueMeasurementField, FairValueMeasurementFieldCode>;

const byField = (issues: readonly FairValueMeasurementFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: FairValueMeasurementInput) =>
  byField(fairValueMeasurementFieldIssues(input));

/**
 * One field as the stale rule sees it (D1321 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "26.001" differs from "26"
 * while "26.0", "026" and "26" are one price.
 */
function fieldState(
  field: FairValueMeasurementField,
  value: string,
  code?: FairValueMeasurementFieldCode,
) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, fairValueMeasurementFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if the
 * principal market or an amount's validity or normalised value changes. It takes the input's
 * `codes` already found (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: FairValueMeasurementInput, codes: FieldCodes) {
  const states = fairValueMeasurementFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: FairValueMeasurementForm) {
  const calculated = calculateFairValueMeasurement(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
