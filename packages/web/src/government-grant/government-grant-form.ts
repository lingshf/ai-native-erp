import {
  calculateGovernmentGrant,
  type GovernmentGrantField,
  governmentGrantFieldIssues,
  type GovernmentGrantFieldCode,
  type GovernmentGrantInput,
  hundredths,
} from "@erp/core/contracts/government-grant";

// FAMA-52 (D1173): FA-26's form and what the page derives from it without React: the business key
// and the issues by field. The form is the core input itself — four fields as typed — so the page,
// the core and ✦ all receive the same object.

export const fields = [
  "cost",
  "residual",
  "life",
  "grant",
] as const satisfies readonly GovernmentGrantField[];

/** A new page: every field empty. */
export const emptyForm: GovernmentGrantInput = { cost: "", residual: "", life: "", grant: "" };

/** Teaching sample FA-26 (FAMA-52), the same numbers as `@erp/core/textbook` `fa26Inputs`. */
export const fa26Form: GovernmentGrantInput = {
  cost: "1200000.00",
  residual: "0",
  life: "10",
  grant: "600000.00",
};

/**
 * One field as the stale rule sees it (Team Leader ruling, #940): whether the core accepts it,
 * and its value — amounts in whole cents, the life in years — once the field's own format rule
 * reads it. Text the format rule refuses stays as typed. So "0" and "-0.00" are one residual,
 * while "10.00" (life) and "01200000.00" (cost) differ from "10" and "1200000.00".
 */
function fieldState(field: GovernmentGrantField, value: string, code?: GovernmentGrantFieldCode) {
  const valid = code === undefined;
  if (code === "required" || code === "invalid") return [valid, value] as const;
  return [valid, `${field === "life" ? BigInt(value) : hundredths(value)}`] as const;
}

/**
 * The business key (S59 rule 11): the company and each field's state, so an answer is stale if
 * and only if a field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, input: GovernmentGrantInput): string {
  const codes = new Map(governmentGrantFieldIssues(input).map(({ path, code }) => [path[0], code]));
  const key = fields.map((field) => fieldState(field, input[field], codes.get(field)));
  return `${company} ${JSON.stringify(key)}`;
}

/**
 * The core's result — computed here once per render, claims included (S62 rule 30) — and each
 * filled field's problem by its name. An empty field is not marked: it only keeps the result
 * hidden.
 */
export function issuesByField(input: GovernmentGrantInput) {
  const calculated = calculateGovernmentGrant(input);
  const issues = new Map<GovernmentGrantField, GovernmentGrantFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues)
    if (code !== "required") issues.set(path[0], code);
  return { calculated, issues };
}
