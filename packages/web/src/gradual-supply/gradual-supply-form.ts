import {
  calculateGradualSupply,
  type GradualSupplyField,
  type GradualSupplyFieldCode,
  type GradualSupplyFieldIssue,
  type GradualSupplyInput,
  gradualSupplyFieldIssues,
  gradualSupplyFieldText,
  gradualSupplyFields,
} from "@erp/core/contracts/gradual-supply";

// FAMA-95 (D1353): MA-44's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the eight fields as typed,
// trimmed.

export type GradualSupplyForm = GradualSupplyInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  gradualSupplyFields.map((field) => [field, ""]),
) as GradualSupplyForm;

/** Teaching sample MA-44 (FAMA-95), the same values as `@erp/core/textbook` `ma44Inputs`. */
export const ma44Form: GradualSupplyForm = {
  annualDemand: "3600",
  dailyUsage: "10",
  carryingRate: "20",
  setupCost: "600",
  makeUnitCost: "3",
  dailyOutput: "50",
  orderCost: "10",
  buyUnitPrice: "4",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<GradualSupplyField, GradualSupplyFieldCode>;

const byField = (issues: readonly GradualSupplyFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: GradualSupplyInput) => byField(gradualSupplyFieldIssues(input));

/**
 * One field as the stale rule sees it: whether the core accepts it on its own and its normalised
 * value. Text the format rule refuses stays as typed, so "0600" and "600" are one setup cost
 * while "3600.0" is not an annual demand.
 */
function fieldState(field: GradualSupplyField, value: string, code?: GradualSupplyFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, gradualSupplyFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: GradualSupplyInput, codes: FieldCodes) {
  const states = gradualSupplyFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: GradualSupplyForm) {
  const calculated = calculateGradualSupply(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
