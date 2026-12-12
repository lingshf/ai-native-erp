import {
  calculateGovernmentGrant,
  type GovernmentGrantField,
  type GovernmentGrantFieldCode,
  type GovernmentGrantInput,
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
 * "5", "5.0" and "5.00" as one amount in hundredths; anything the core refuses, such as "07"
 * or "5.000", as typed, so an invalid edit never shares a valid input's key.
 */
function hundredths(value: string) {
  const match = /^(0|[1-9]\d*)(?:\.(\d{1,2}))?$/u.exec(value);
  if (!match) return value;
  const [, units = "0", fraction = ""] = match;
  return `${BigInt(units) * 100n + BigInt(fraction.padEnd(2, "0"))}`;
}

/**
 * The business key (S59 rule 11): the company and the four inputs normalised — amounts in
 * hundredths; the life as typed, since a valid life has one spelling ("10.00" and "010" are
 * refused). It only normalises text; it never calls the calculation.
 */
export function businessKey(company: string, input: GovernmentGrantInput): string {
  const key = fields.map((field) => (field === "life" ? input.life : hundredths(input[field])));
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
