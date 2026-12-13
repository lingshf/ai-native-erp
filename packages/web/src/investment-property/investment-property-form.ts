import {
  calculateInvestmentProperty,
  hundredths,
  type InvestmentPropertyField,
  type InvestmentPropertyFieldCode,
  type InvestmentPropertyForm,
  type InvestmentPropertyInput,
  investmentPropertyFieldIssues,
  investmentPropertyInput,
  MAX_YEARS,
} from "@erp/core/contracts/investment-property";

// FAMA-54 (D1183): FA-27's form and what the page derives from it without React: the business
// key, the fair value cells for a new m and the issues by field. The form is the core's own form
// — the four scalar fields as typed and one text per fair value cell — so the page, the core and
// ✦ all read the same object.

export const fields = [
  "cost",
  "residual",
  "life",
  "years",
] as const satisfies readonly InvestmentPropertyField[];

/** A new page: every field empty and no fair value cell until m is given. */
export const emptyForm: InvestmentPropertyForm = {
  cost: "",
  residual: "",
  life: "",
  years: "",
  fairValues: [],
};

/** Teaching sample FA-27 (FAMA-54), the same numbers as `@erp/core/textbook` `fa27Inputs`. */
export const fa27Form: InvestmentPropertyForm = {
  cost: "10000000.00",
  residual: "0",
  life: "20",
  years: "3",
  fairValues: ["10600000.00", "10300000.00", "11200000.00"],
};

/** m as a cell count when the core accepts it as a whole number from 1 to 10 (D1183). */
function cellCount(years: string): number | undefined {
  if (!/^\d{1,12}$/u.test(years)) return undefined;
  const count = Number(years);
  return count >= 1 && count <= MAX_YEARS ? count : undefined;
}

/**
 * The form after m is typed: a legal m keeps the first min(old, new) cells and adds empty ones;
 * an illegal m keeps the cells of the last legal m.
 */
export function withYears(form: InvestmentPropertyForm, years: string): InvestmentPropertyForm {
  const count = cellCount(years);
  if (count === undefined) return { ...form, years };
  const kept = form.fairValues.slice(0, count);
  const added = Array.from({ length: count - kept.length }, () => "");
  return { ...form, years, fairValues: [...kept, ...added] };
}

/**
 * What ✦ sends: the core's four keys. m is not on the wire — it is the number of fair values — so
 * while m itself is wrong no fair value is sent and the server refuses the input as the page does.
 */
export function wireInput(form: InvestmentPropertyForm): InvestmentPropertyInput {
  const input = investmentPropertyInput(form);
  return cellCount(form.years) === undefined ? { ...input, fairValues: [] } : input;
}

/** A field's key in the issue map: its name, or `fairValues.k` for the k-th cell (from 0). */
export type FieldKey = InvestmentPropertyField | `fairValues.${number}`;
const keyOf = (path: readonly (string | number)[]) => path.join(".") as FieldKey;

/**
 * One field as the stale rule sees it (Team Leader ruling, #940): whether the core accepts it,
 * and its value — amounts in whole cents, n and m in years — once the field's own format rule
 * reads it. Text the format rule refuses stays as typed. So "1.5" and "1.50" are one fair value,
 * while "20.00" (life) differs from "20".
 */
function fieldState(whole: boolean, value: string, code?: InvestmentPropertyFieldCode) {
  const valid = code === undefined;
  if (code === "required" || code === "invalid") return [valid, value] as const;
  return [valid, `${whole ? BigInt(value) : hundredths(value)}`] as const;
}

/**
 * The business key (S59 rule 11): the company and each field's state, so an answer is stale if
 * and only if a field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, form: InvestmentPropertyForm): string {
  const codes = new Map(
    investmentPropertyFieldIssues(form).map(({ path, code }) => [keyOf(path), code]),
  );
  const whole = (field: InvestmentPropertyField) => field === "life" || field === "years";
  const scalars = fields.map((field) => fieldState(whole(field), form[field], codes.get(field)));
  const cells = form.fairValues.map((value, at) =>
    fieldState(false, value, codes.get(`fairValues.${at}`)),
  );
  return `${company} ${JSON.stringify([scalars, cells])}`;
}

/**
 * The core's result — computed here once per render, claims included (S62 rule 30) — and each
 * field's problem by its key. An empty scalar field is not marked, it only keeps the result
 * hidden; an empty fair value cell is marked `required`, so the cells a larger m adds say so.
 */
export function issuesByField(form: InvestmentPropertyForm) {
  const calculated = calculateInvestmentProperty(form);
  const issues = new Map<FieldKey, InvestmentPropertyFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues)
    if (code !== "required" || path[0] === "fairValues") issues.set(keyOf(path), code);
  return { calculated, issues };
}
