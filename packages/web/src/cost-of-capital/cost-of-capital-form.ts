import {
  type CostOfCapitalField,
  type CostOfCapitalFieldCode,
  type CostOfCapitalInput,
  calculateCostOfCapital,
  costOfCapitalFieldIssues,
  costOfCapitalFields,
  hundredths,
} from "@erp/core/contracts/cost-of-capital";

// FAMA-56 (D1195): MA-23's form and what the page derives from it without React: the business key
// and the issues by field. The form is the core's own input, so the page, the core and ✦ all read
// the same object.

/** The three input groups in Tab order (D1195 page). */
export const fieldGroups = {
  capm: ["riskFree", "beta", "marketReturn"],
  ddm: ["dividend", "price", "growth"],
  debt: ["debtRate", "taxRate", "debtValue", "equityValue"],
} as const satisfies Record<string, readonly CostOfCapitalField[]>;

/** A new page: every field empty. */
export const emptyForm: CostOfCapitalInput = {
  riskFree: "",
  beta: "",
  marketReturn: "",
  dividend: "",
  price: "",
  growth: "",
  debtRate: "",
  taxRate: "",
  debtValue: "",
  equityValue: "",
};

/** Teaching sample MA-23 (FAMA-56), the same numbers as `@erp/core/textbook` `ma23Inputs`. */
export const ma23Form: CostOfCapitalInput = {
  riskFree: "3.00",
  beta: "1.20",
  marketReturn: "9.00",
  dividend: "1.50",
  price: "25.00",
  growth: "5.00",
  debtRate: "6.00",
  taxRate: "25.00",
  debtValue: "4000000.00",
  equityValue: "6000000.00",
};

/**
 * One field as the stale rule sees it (S59 rule 11): whether the core accepts it, and its value in
 * 0.01 units (percent, β) or cents. Text the format rule refuses stays as typed, so β "1.200"
 * differs from "1.20" while "1.2" and "1.20" are one value.
 */
function fieldState(value: string, code?: CostOfCapitalFieldCode) {
  const valid = code === undefined;
  if (code === "required" || code === "invalid") return [valid, value] as const;
  return [valid, `${hundredths(value)}`] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, form: CostOfCapitalInput): string {
  const codes = new Map(costOfCapitalFieldIssues(form).map(({ path, code }) => [path[0], code]));
  const states = costOfCapitalFields.map((field) => fieldState(form[field], codes.get(field)));
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S62 rule 30) — and each
 * field's problem. An empty field is not marked, it only keeps the result hidden.
 */
export function issuesByField(form: CostOfCapitalInput) {
  const calculated = calculateCostOfCapital(form);
  const issues = new Map<CostOfCapitalField, CostOfCapitalFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues) {
    if (code !== "required") issues.set(path[0], code);
  }
  return { calculated, issues };
}
