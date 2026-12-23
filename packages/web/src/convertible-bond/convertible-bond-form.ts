import {
  calculateConvertibleBondFinancing,
  type ConvertibleBondField,
  type ConvertibleBondFieldCode,
  type ConvertibleBondFieldIssue,
  type ConvertibleBondFinancingInput,
  convertibleBondFieldIssues,
  convertibleBondFieldText,
  convertibleBondFields,
} from "@erp/core/contracts/convertible-bond";

// FAMA-85 (D1327): MA-39's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the twelve fields as typed,
// trimmed.

export type ConvertibleBondForm = ConvertibleBondFinancingInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  convertibleBondFields.map((field) => [field, ""]),
) as ConvertibleBondForm;

/** Teaching sample MA-39 (FAMA-85), the same values as `@erp/core/textbook` `ma39Inputs`. */
export const ma39Form: ConvertibleBondForm = {
  faceValue: "1000",
  issuePrice: "1000",
  couponRate: "10",
  term: "10",
  conversionRatio: "40",
  sharePrice: "22",
  growthRate: "6",
  callYear: "8",
  callPrice: "1050",
  straightRate: "12",
  taxRate: "25",
  equityCost: "15",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<ConvertibleBondField, ConvertibleBondFieldCode>;

const byField = (issues: readonly ConvertibleBondFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: ConvertibleBondFinancingInput) =>
  byField(convertibleBondFieldIssues(input));

/**
 * One field as the stale rule sees it (D1327 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "10.00", "010" and "10" are
 * one coupon rate while "8.0" is not a call year.
 */
function fieldState(field: ConvertibleBondField, value: string, code?: ConvertibleBondFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, convertibleBondFieldText(field, value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(
  company: string,
  input: ConvertibleBondFinancingInput,
  codes: FieldCodes,
) {
  const states = convertibleBondFields.map((field) =>
    fieldState(field, input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked, it only
 * hides the result.
 */
export function issuesByField(form: ConvertibleBondForm) {
  const calculated = calculateConvertibleBondFinancing(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
