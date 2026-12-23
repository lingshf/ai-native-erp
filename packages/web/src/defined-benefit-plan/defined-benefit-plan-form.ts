import {
  calculateDefinedBenefitPlan,
  type DefinedBenefitPlanField,
  type DefinedBenefitPlanFieldCode,
  type DefinedBenefitPlanFieldIssue,
  type DefinedBenefitPlanInput,
  definedBenefitPlanFieldIssues,
  definedBenefitPlanFieldText,
  definedBenefitPlanFields,
} from "@erp/core/contracts/defined-benefit-plan";

// FAMA-84 (D1326): FA-41's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the eight amounts as typed,
// trimmed.

export type DefinedBenefitPlanForm = DefinedBenefitPlanInput;

/** A new page: every amount empty. */
export const emptyForm = Object.fromEntries(
  definedBenefitPlanFields.map((field) => [field, ""]),
) as DefinedBenefitPlanForm;

/** Teaching sample FA-41 (FAMA-84), the same values as `@erp/core/textbook` `fa41Inputs`. */
export const fa41Form: DefinedBenefitPlanForm = {
  openingObligation: "1000.00",
  openingAssets: "800.00",
  discountRate: "5.00",
  currentServiceCost: "120.00",
  contributions: "100.00",
  benefitsPaid: "60.00",
  closingObligation: "1150.00",
  closingAssets: "870.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<DefinedBenefitPlanField, DefinedBenefitPlanFieldCode>;

const byField = (issues: readonly DefinedBenefitPlanFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: DefinedBenefitPlanInput) =>
  byField(definedBenefitPlanFieldIssues(input));

/**
 * One field as the stale rule sees it (D1326 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "870.001" differs from "870"
 * while "870.0", "0870" and "870" are one amount.
 */
function fieldState(value: string, code?: DefinedBenefitPlanFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, definedBenefitPlanFieldText(value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if an
 * amount's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: DefinedBenefitPlanInput, codes: FieldCodes) {
  const states = definedBenefitPlanFields.map((field) =>
    fieldState(input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: DefinedBenefitPlanForm) {
  const calculated = calculateDefinedBenefitPlan(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
