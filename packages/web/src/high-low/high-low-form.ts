import {
  calculateHighLow,
  type HighLowFieldCode,
  type HighLowInput,
  type HighLowRow,
  MAX_ROWS,
  MIN_ROWS,
} from "@erp/core/contracts/high-low";

// FAMA-51 (D1166): MA-21's form as the page holds it and what the page derives from it without
// React: the core input, the business key and the issues by path. Rows carry a key for React and
// the focus; the core input and the ✦ request have none. A blank forecast is sent as null.

export type PeriodRow = HighLowRow & { readonly id: number };
export interface HighLowForm {
  readonly rows: readonly PeriodRow[];
  readonly forecast: string;
}
/** A form before its rows have keys: the empty page and the sample. */
export interface UnkeyedForm {
  readonly rows: readonly HighLowRow[];
  readonly forecast: string;
}

export const rowBounds = { min: MIN_ROWS, max: MAX_ROWS } as const;
export const blankRow: HighLowRow = { activity: "", cost: "" };

/** A new page: two empty periods and no forecast. */
export const emptyForm: UnkeyedForm = { rows: [blankRow, blankRow], forecast: "" };

/** Teaching sample MA-21 (FAMA-51), the same numbers as `@erp/core/textbook` `ma21Inputs`. */
export const ma21Form: UnkeyedForm = {
  rows: [
    { activity: "4000", cost: "15000.00" },
    { activity: "5500", cost: "17800.00" },
    { activity: "3000", cost: "12600.00" },
    { activity: "7000", cost: "21000.00" },
    { activity: "6000", cost: "19700.00" },
    { activity: "4500", cost: "16300.00" },
  ],
  forecast: "6500",
};

/** Exactly what the core and ✦ receive: no row keys, and null for a blank forecast. */
export function coreInput(form: HighLowForm): HighLowInput {
  return {
    rows: form.rows.map(({ activity, cost }) => ({ activity, cost })),
    forecast: form.forecast === "" ? null : form.forecast,
  };
}

/** "0700" and "700" as one whole number; else as typed. */
const whole = (value: string) => (/^\d+$/u.test(value) ? `${BigInt(value)}` : value);

/**
 * What ✦ sends: activities and the forecast without leading zeros. The page accepts any number
 * of them, the wire only 20 characters, so a valid page must never send what the server refuses.
 */
export function wireInput(input: HighLowInput): HighLowInput {
  return {
    rows: input.rows.map((row) => ({ activity: whole(row.activity), cost: row.cost })),
    forecast: input.forecast === null ? null : whole(input.forecast),
  };
}

/** "5", "5.0" and "5.00" as one amount in hundredths; else as typed. */
function hundredths(value: string) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/u.exec(value);
  if (!match) return value;
  const [, units = "0", fraction = ""] = match;
  return `${BigInt(units) * 100n + BigInt(fraction.padEnd(2, "0"))}`;
}

/**
 * The business key (S59 rule 11): the company and every input normalised — activities as whole
 * numbers, costs in hundredths, the forecast as a whole number or null, rows in input order. It
 * only normalises text; it never calls the calculation.
 */
export function businessKey(company: string, input: HighLowInput): string {
  return `${company} ${JSON.stringify([
    input.rows.map((row) => [whole(row.activity), hundredths(row.cost)]),
    input.forecast === null ? null : whole(input.forecast),
  ])}`;
}

/**
 * The core's result — computed here once per render, claims included (S62 rule 30) — and each
 * filled field's problem by its path, e.g. `rows.2.cost` or `forecast`. An empty field is not
 * marked: it only keeps the result hidden.
 */
export function issuesByPath(input: HighLowInput) {
  const calculated = calculateHighLow(input);
  const issues = new Map<string, HighLowFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues)
    if (code !== "required") issues.set(path.join("."), code);
  return { calculated, issues };
}
