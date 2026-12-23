import {
  calculatePortfolioRisk,
  type PortfolioRiskField,
  type PortfolioRiskFieldCode,
  type PortfolioRiskFieldIssue,
  type PortfolioRiskInput,
  portfolioRiskFieldIssues,
  portfolioRiskFields,
  portfolioRiskFieldText,
} from "@erp/core/contracts/portfolio-risk";

// FAMA-83 (D1322): MA-38's form and what the page derives from it without React: the business
// key and the issues by field. The form is the core's input itself: the six numbers as typed,
// trimmed.

export type PortfolioRiskForm = PortfolioRiskInput;

/** A new page: every field empty. */
export const emptyForm = Object.fromEntries(
  portfolioRiskFields.map((field) => [field, ""]),
) as PortfolioRiskForm;

/** Teaching sample MA-38 (FAMA-83), the same values as `@erp/core/textbook` `ma38Inputs`. */
export const ma38Form: PortfolioRiskForm = {
  returnA: "10.00",
  stdDevA: "12.00",
  returnB: "18.00",
  stdDevB: "20.00",
  weightA: "50.00",
  correlation: "0.20",
};

/**
 * Every field's problem as the core found it, `required` included, keyed in Tab order (D1280 ③);
 * `issues` are the marked ones among them.
 */
export type FieldCodes = ReadonlyMap<PortfolioRiskField, PortfolioRiskFieldCode>;

const byField = (issues: readonly PortfolioRiskFieldIssue[]): FieldCodes =>
  new Map(issues.map(({ field, code }) => [field, code]));

/** The field rules alone, for an input the page did not calculate (the answered one). */
export const fieldCodes = (input: PortfolioRiskInput) => byField(portfolioRiskFieldIssues(input));

/**
 * One field as the stale rule sees it (D1322 a′): whether the core accepts it on its own and its
 * normalised value. Text the format rule refuses stays as typed, so "0.201" differs from "0.2",
 * while "0.2", "00.20" and "0.20" are one correlation, and "-0" and "0" one too.
 */
function fieldState(value: string, code?: PortfolioRiskFieldCode) {
  if (code === "required" || code === "invalid") return [false, value] as const;
  return [code === undefined, portfolioRiskFieldText(value)] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It takes the input's `codes` already found
 * (D1280 ③) and never calls the field rules or the calculation.
 */
export function businessKey(company: string, input: PortfolioRiskInput, codes: FieldCodes) {
  const states = portfolioRiskFields.map((field) =>
    fieldState(input[field] ?? "", codes.get(field)),
  );
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S63 rule 30) — with every
 * field's problem (`codes`) and the marked ones (`issues`). An empty field is not marked; it only
 * hides the result.
 */
export function issuesByField(form: PortfolioRiskForm) {
  const calculated = calculatePortfolioRisk(form);
  const codes = byField(calculated.status === "fieldIssues" ? calculated.issues : []);
  const issues: FieldCodes = new Map([...codes].filter(([, code]) => code !== "required"));
  return { calculated, codes, issues };
}
