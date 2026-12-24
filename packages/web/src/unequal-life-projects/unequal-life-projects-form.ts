import {
  calculateUnequalLifeProjects,
  type UnequalLifeProjectsField,
  type UnequalLifeProjectsFieldCode,
  type UnequalLifeProjectsFieldIssue,
  type UnequalLifeProjectsInput,
  unequalLifeProjectsFieldIssues,
  unequalLifeProjectsFieldText,
  unequalLifeProjectsFields,
} from "@erp/core/contracts/unequal-life-projects";

// FAMA-97 (D1362): MA-45's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the seven fields as typed,
// trimmed.

export type UnequalLifeProjectsForm = UnequalLifeProjectsInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  unequalLifeProjectsFields.map((field) => [field, ""]),
) as UnequalLifeProjectsForm;

/** Teaching sample MA-45 (FAMA-97), the same values as `@erp/core/textbook` `ma45Inputs`. */
export const ma45Form: UnequalLifeProjectsForm = {
  investmentA: "100000",
  annualCashFlowA: "45000",
  lifeA: "3",
  investmentB: "160000",
  annualCashFlowB: "40000",
  lifeB: "6",
  discountRate: "10",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<UnequalLifeProjectsField, UnequalLifeProjectsFieldCode>;

const byField = (issues: readonly UnequalLifeProjectsFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: UnequalLifeProjectsInput) =>
  byField(unequalLifeProjectsFieldIssues(input));

/**
 * One field as the stale rule sees it: whether the core accepts it on its own and its normalised
 * value. Text the format rule refuses stays as typed, so "0100000" and "100000" are one
 * investment while "10%" is not a cost of capital.
 */
function fieldState(
  field: UnequalLifeProjectsField,
  value: string,
  code?: UnequalLifeProjectsFieldCode,
) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, unequalLifeProjectsFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: UnequalLifeProjectsInput, codes: FieldCodes) {
  const states = unequalLifeProjectsFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: UnequalLifeProjectsForm) {
  const calculated = calculateUnequalLifeProjects(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
