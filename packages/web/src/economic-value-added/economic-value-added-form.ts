import {
  type EconomicValueAddedField,
  type EconomicValueAddedFieldCode,
  type EconomicValueAddedInput,
  calculateEconomicValueAdded,
  economicValueAddedFieldIssues,
  economicValueAddedFields,
  hundredths,
} from "@erp/core/contracts/economic-value-added";

// FAMA-57 (D1213): MA-24's form and what the page derives from it without React: the business key
// and the issues by field. The form is the core's own input, so the page, the core and ✦ all read
// the same object.

/** The three input groups in Tab order (D1213 page). */
export const fieldGroups = {
  profit: ["netProfit", "interest", "rdAdjust", "taxRate"],
  capital: ["equity", "debt", "construction"],
  rate: ["costRate"],
} as const satisfies Record<string, readonly EconomicValueAddedField[]>;

/** A new page: every field empty. */
export const emptyForm: EconomicValueAddedInput = {
  netProfit: "",
  interest: "",
  rdAdjust: "",
  taxRate: "",
  equity: "",
  debt: "",
  construction: "",
  costRate: "",
};

/** Teaching sample MA-24 (FAMA-57), the same numbers as `@erp/core/textbook` `ma24Inputs`. */
export const ma24Form: EconomicValueAddedInput = {
  netProfit: "8000000.00",
  interest: "2000000.00",
  rdAdjust: "4000000.00",
  taxRate: "25.00",
  equity: "60000000.00",
  debt: "40000000.00",
  construction: "10000000.00",
  costRate: "5.50",
};

/**
 * One field as the stale rule sees it (D1213 a′): whether the core accepts it on its own, and its
 * value in cents or 0.01 percent. Text the format rule refuses stays as typed, so T "25.000"
 * differs from "25.00" while "25" and "25.00" are one value.
 */
function fieldState(value: string, code?: EconomicValueAddedFieldCode) {
  const valid = code === undefined;
  if (code === "required" || code === "invalid") return [valid, value] as const;
  return [valid, `${hundredths(value)}`] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, form: EconomicValueAddedInput): string {
  const issues = economicValueAddedFieldIssues(form);
  const codes = new Map(issues.map(({ path, code }) => [path[0], code]));
  const states = economicValueAddedFields.map((field) => fieldState(form[field], codes.get(field)));
  return `${company} ${JSON.stringify(states)}`;
}

/**
 * The core's result — computed here once per render, claims included (S62 rule 30) — and each
 * field's problem. An empty field is not marked, it only keeps the result hidden.
 */
export function issuesByField(form: EconomicValueAddedInput) {
  const calculated = calculateEconomicValueAdded(form);
  const issues = new Map<EconomicValueAddedField, EconomicValueAddedFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues) {
    if (code !== "required") issues.set(path[0], code);
  }
  return { calculated, issues };
}
