import {
  calculateProjectSensitivity,
  type ProjectSensitivityField,
  type ProjectSensitivityFieldCode,
  type ProjectSensitivityFieldIssue,
  type ProjectSensitivityInput,
  projectSensitivityFieldIssues,
  projectSensitivityFieldText,
  projectSensitivityFields,
} from "@erp/core/contracts/project-sensitivity";

// FAMA-87 (D1332): MA-40's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the eight fields as typed,
// trimmed.

export type ProjectSensitivityForm = ProjectSensitivityInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  projectSensitivityFields.map((field) => [field, ""]),
) as ProjectSensitivityForm;

/** Teaching sample MA-40 (FAMA-87), the same values as `@erp/core/textbook` `ma40Inputs`. */
export const ma40Form: ProjectSensitivityForm = {
  investment: "600000",
  life: "5",
  volume: "10000",
  price: "100",
  unitVariableCost: "60",
  fixedCost: "200000",
  taxRate: "25",
  discountRate: "10",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<ProjectSensitivityField, ProjectSensitivityFieldCode>;

const byField = (issues: readonly ProjectSensitivityFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: ProjectSensitivityInput) =>
  byField(projectSensitivityFieldIssues(input));

/**
 * One field as the stale rule sees it (D1332 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "100.00", "0100" and "100" are
 * one price while "5.0" is not a life.
 */
function fieldState(
  field: ProjectSensitivityField,
  value: string,
  code?: ProjectSensitivityFieldCode,
) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, projectSensitivityFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: ProjectSensitivityInput, codes: FieldCodes) {
  const states = projectSensitivityFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: ProjectSensitivityForm) {
  const calculated = calculateProjectSensitivity(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
