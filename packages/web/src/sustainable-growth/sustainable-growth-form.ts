import {
  calculateSustainableGrowth,
  type SustainableGrowthField,
  type SustainableGrowthFieldCode,
  type SustainableGrowthFieldIssue,
  type SustainableGrowthInput,
  sustainableGrowthFieldIssues,
  sustainableGrowthFields,
  sustainableGrowthFieldText,
} from "@erp/core/contracts/sustainable-growth";

// FAMA-80 (D1316): MA-36's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the five ratios as typed,
// trimmed.

export type SustainableGrowthForm = SustainableGrowthInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  sustainableGrowthFields.map((field) => [field, ""]),
) as SustainableGrowthForm;

/** Teaching sample MA-36 (FAMA-80), the same values as `@erp/core/textbook` `ma36Inputs`. */
export const ma36Form: SustainableGrowthForm = {
  profitMargin: "10.00",
  assetTurnover: "1.00",
  equityMultiplier: "2.00",
  retentionRatio: "40.00",
  plannedGrowth: "12.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<SustainableGrowthField, SustainableGrowthFieldCode>;

const byField = (issues: readonly SustainableGrowthFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: SustainableGrowthInput) =>
  byField(sustainableGrowthFieldIssues(input));

/**
 * One field as the stale rule sees it (D1316 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "12.001" differs from "12"
 * while "12.0", "012" and "12" are one rate.
 */
function fieldState(
  field: SustainableGrowthField,
  value: string,
  code?: SustainableGrowthFieldCode,
) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, sustainableGrowthFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: SustainableGrowthInput, codes: FieldCodes) {
  const states = sustainableGrowthFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: SustainableGrowthForm) {
  const calculated = calculateSustainableGrowth(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
