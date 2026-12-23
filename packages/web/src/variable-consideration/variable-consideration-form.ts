import {
  calculateVariableConsideration,
  VARIABLE_CONSIDERATION_DEFAULT_METHOD,
  type VariableConsiderationField,
  type VariableConsiderationFieldCode,
  type VariableConsiderationFieldIssue,
  type VariableConsiderationInput,
  variableConsiderationFieldIssues,
  variableConsiderationFieldText,
  variableConsiderationFields,
} from "@erp/core/contracts/variable-consideration";

// FAMA-90 (D1340): FA-44's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the eight numbers as typed,
// trimmed, and the method the select always holds.

export type VariableConsiderationForm = VariableConsiderationInput;

/** A new page: the expected value method chosen, every number empty, keys in Tab order. */
export const emptyForm = Object.fromEntries(
  variableConsiderationFields.map((field) => [
    field,
    field === "method" ? VARIABLE_CONSIDERATION_DEFAULT_METHOD : "",
  ]),
) as VariableConsiderationForm;

/** Teaching sample FA-44 (FAMA-90), the same values as `@erp/core/textbook` `fa44Inputs`. */
export const fa44Form: VariableConsiderationForm = {
  fixedConsideration: "1000000.00",
  amount1: "0.00",
  probability1: "20.00",
  amount2: "100000.00",
  probability2: "30.00",
  amount3: "200000.00",
  probability3: "50.00",
  method: "expectedValue",
  constraintAmount: "100000.00",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<VariableConsiderationField, VariableConsiderationFieldCode>;

const byField = (issues: readonly VariableConsiderationFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: VariableConsiderationInput) =>
  byField(variableConsiderationFieldIssues(input));

/**
 * One field as the stale rule sees it (D1340 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "100,000" differs from
 * "100000" while "100000.00", "0100000" and "100000" are one amount.
 */
function fieldState(
  input: VariableConsiderationInput,
  field: VariableConsiderationField,
  codes: FieldCodes,
) {
  const value = input[field] ?? "";
  const code = codes.get(field);
  if (field === "method" || code === "required" || code === "invalid")
    return [code === undefined, value] as const;
  return [code === undefined, variableConsiderationFieldText(value)] as const;
}

/**
 * The business key: the company, the method and each number's state, so an answer is stale if
 * and only if the method, a value's validity or its normalised value changes. It takes the
 * input's `codes` already found (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: VariableConsiderationInput, codes: FieldCodes) {
  const states = variableConsiderationFields.map((field) => fieldState(input, field, codes));
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: VariableConsiderationForm) {
  const calculated = calculateVariableConsideration(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
