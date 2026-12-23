import {
  calculateEquityMethodTransition,
  type EquityMethodTransitionField,
  type EquityMethodTransitionFieldCode,
  type EquityMethodTransitionFieldIssue,
  type EquityMethodTransitionInput,
  equityMethodTransitionFieldIssues,
  equityMethodTransitionFieldText,
  equityMethodTransitionFields,
} from "@erp/core/contracts/equity-method-transition";

// FAMA-86 (D1331): FA-42's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the ten values as typed,
// trimmed.

export type EquityMethodTransitionForm = EquityMethodTransitionInput;

/** A new page: every value empty. */
export const emptyForm = Object.fromEntries(
  equityMethodTransitionFields.map((field) => [field, ""]),
) as EquityMethodTransitionForm;

/** Teaching sample FA-42 (FAMA-86), the same values as `@erp/core/textbook` `fa42Inputs`. */
export const fa42Form: EquityMethodTransitionForm = {
  originalCost: "6000000.00",
  originalPercent: "60.00",
  acquisitionFairNetAssets: "9000000.00",
  disposedPercent: "20.00",
  disposalProceeds: "2600000.00",
  priorProfit: "1500000.00",
  priorDividends: "300000.00",
  currentProfit: "500000.00",
  ociChange: "200000.00",
  reserveRate: "10.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<EquityMethodTransitionField, EquityMethodTransitionFieldCode>;

const byField = (issues: readonly EquityMethodTransitionFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: EquityMethodTransitionInput) =>
  byField(equityMethodTransitionFieldIssues(input));

/**
 * One field as the stale rule sees it (D1331 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "2600000.001" differs from
 * "2600000" while "2600000.0", "02600000" and "2600000" are one amount, as are "-0" and "0".
 */
function fieldState(value: string, code?: EquityMethodTransitionFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, equityMethodTransitionFieldText(value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * value's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(
  company: string,
  input: EquityMethodTransitionInput,
  codes: FieldCodes,
) {
  const states = equityMethodTransitionFields.map((field) =>
    fieldState(input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: EquityMethodTransitionForm) {
  const calculated = calculateEquityMethodTransition(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
