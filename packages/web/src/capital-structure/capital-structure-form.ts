import {
  type CapitalStructureField,
  type CapitalStructureFieldCode,
  type CapitalStructureFieldIssue,
  type CapitalStructureInput,
  calculateCapitalStructure,
  capitalStructureFieldIssues,
  capitalStructureFieldText,
  capitalStructureFields,
} from "@erp/core/contracts/capital-structure";

// FAMA-99 (D1365): MA-46's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the thirteen fields as typed,
// trimmed. Written as MA-45's (unequal-life-projects-form.ts).

export type CapitalStructureForm = CapitalStructureInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  capitalStructureFields.map((field) => [field, ""]),
) as CapitalStructureForm;

/** Teaching sample MA-46 (FAMA-99), the same values as `@erp/core/textbook` `ma46Inputs`. */
export const ma46Form: CapitalStructureForm = {
  ebit: "5000000",
  taxRate: "25",
  riskFree: "6",
  marketReturn: "10",
  debt1: "0",
  debtRate1: "0",
  beta1: "1.2",
  debt2: "10000000",
  debtRate2: "8",
  beta2: "1.3",
  debt3: "20000000",
  debtRate3: "10",
  beta3: "1.8",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<CapitalStructureField, CapitalStructureFieldCode>;

const byField = (issues: readonly CapitalStructureFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: CapitalStructureInput) =>
  byField(capitalStructureFieldIssues(input));

/**
 * One field as the stale rule sees it: whether the core accepts it on its own and its normalised
 * value. Text the format rule refuses stays as typed, so "5000000" and "5000000.00" are one EBIT
 * while "25%" is not a tax rate.
 */
function fieldState(value: string, code?: CapitalStructureFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, capitalStructureFieldText(value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: CapitalStructureInput, codes: FieldCodes) {
  const states = capitalStructureFields.map((field) =>
    fieldState(input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: CapitalStructureForm) {
  const calculated = calculateCapitalStructure(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
