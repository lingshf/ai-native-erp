import {
  type ContractCostsField,
  type ContractCostsFieldCode,
  type ContractCostsFieldIssue,
  type ContractCostsInput,
  calculateContractCosts,
  contractCostsFieldIssues,
  contractCostsFieldText,
  contractCostsFields,
} from "@erp/core/contracts/contract-costs";

// FAMA-96 (D1361): FA-47's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the eight values as typed,
// trimmed.

export type ContractCostsForm = ContractCostsInput;

/** A new page: every field empty, keys in Tab order. */
export const emptyForm = Object.fromEntries(
  contractCostsFields.map((field) => [field, ""]),
) as ContractCostsForm;

/** Teaching sample FA-47 (FAMA-96), the same values as `@erp/core/textbook` `fa47Inputs`. */
export const fa47Form: ContractCostsForm = {
  incrementalCost: "120000",
  otherAcquisitionCost: "25000",
  qualifyingFulfilmentCost: "360000",
  otherFulfilmentCost: "50000",
  amortisationMonths: "60",
  elapsedMonths: "12",
  remainingConsideration: "1000000",
  costsToCome: "700000",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<ContractCostsField, ContractCostsFieldCode>;

const byField = (issues: readonly ContractCostsFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: ContractCostsInput) => byField(contractCostsFieldIssues(input));

/**
 * One field as the stale rule sees it: whether the core accepts it on its own and its normalised
 * value. Text the format rule refuses stays as typed, so "1,000" differs from "1000" while
 * "1000", "1000.00" and "01000" are one amount, and "60" and "060" one period.
 */
function fieldState(input: ContractCostsInput, field: ContractCostsField, codes: FieldCodes) {
  const value = input[field] ?? "";
  const code = codes.get(field);
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, contractCostsFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * value's validity or its normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: ContractCostsInput, codes: FieldCodes) {
  const states = contractCostsFields.map((field) => fieldState(input, field, codes));
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: ContractCostsForm) {
  const calculated = calculateContractCosts(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
