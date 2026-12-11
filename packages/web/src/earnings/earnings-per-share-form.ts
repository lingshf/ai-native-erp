import {
  type ConvertibleBondInput,
  calculateEarningsPerShare,
  type EarningsPerShareFieldCode,
  type EarningsPerShareInput,
  MAX_CONVERTIBLES,
  MAX_OPTIONS,
  MAX_SHARE_CHANGES,
  type ShareChangeInput,
  type ShareOptionInput,
} from "@erp/core/contracts/earnings-per-share";

// FAMA-46 (D1135): FA-23's form as the page holds it — the core's input plus a key per row — and
// what the page derives from it without React: the core input, the business key and the issues.

type Keyed<Row> = Row & { readonly id: number };
export type ChangeRow = Keyed<ShareChangeInput>;
export type OptionRow = Keyed<ShareOptionInput>;
export type ConvertibleRow = Keyed<ConvertibleBondInput>;
export interface EarningsPerShareForm {
  readonly profit: string;
  readonly preferredDividends: string;
  readonly openingShares: string;
  readonly changes: readonly ChangeRow[];
  readonly options: readonly OptionRow[];
  readonly convertibles: readonly ConvertibleRow[];
}
export type HeadField = "profit" | "preferredDividends" | "openingShares";
export type RowList = "changes" | "options" | "convertibles";
/** Each list's row as the core reads it. */
export interface RowOf {
  changes: ShareChangeInput;
  options: ShareOptionInput;
  convertibles: ConvertibleBondInput;
}

export const maxRows = {
  changes: MAX_SHARE_CHANGES,
  options: MAX_OPTIONS,
  convertibles: MAX_CONVERTIBLES,
} as const satisfies Record<RowList, number>;

/** A new row of each list; a change starts in January with its shares still to type. */
export const blankRows: { readonly [List in RowList]: RowOf[List] } = {
  changes: { month: 1, shares: "" },
  options: { count: "", exercisePrice: "", averagePrice: "" },
  convertibles: { interest: "", taxRate: "", shares: "" },
};

/** Teaching sample FA-23 (FAMA-46), the same numbers as `@erp/core/textbook` `fa23Inputs`. */
export const fa23Form = {
  profit: "12100000.00",
  preferredDividends: "600000.00",
  openingShares: "10000000",
  changes: [
    { month: 4, shares: "2400000" },
    { month: 10, shares: "-1200000" },
  ],
  options: [{ count: "1000000", exercisePrice: "8.00", averagePrice: "10.00" }],
  convertibles: [{ interest: "800000.00", taxRate: "25", shares: "2000000" }],
} as const;

const withoutId = <Row extends { id: number }>({ id: _key, ...row }: Row) => row;

/** The form without row keys: exactly what the core and the ✦ request receive (D1135 ④). */
export const coreInput = (form: EarningsPerShareForm): EarningsPerShareInput => ({
  profit: form.profit,
  preferredDividends: form.preferredDividends,
  openingShares: form.openingShares,
  changes: form.changes.map(withoutId),
  options: form.options.map(withoutId),
  convertibles: form.convertibles.map(withoutId),
});

/** "8", "8.0" and "8.00" as one value (cents); anything else as typed. */
function normalised(value: string) {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/u.exec(value);
  if (!match) return value;
  const [, sign = "", whole = "0", fraction = ""] = match;
  return `${sign}${BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"))}`;
}
const rowKey = (row: object) => Object.values(row).map((value) => normalised(`${value}`));

/**
 * The business key (S59 rule 11): the company and every input in cents, shares and months as
 * whole numbers, rows in input order, so "8" and "8.00" are one key.
 */
export function businessKey(company: string, input: EarningsPerShareInput): string {
  const { changes, options, convertibles, ...head } = input;
  const lists = [changes, options, convertibles].map((rows) => rows.map(rowKey));
  return `${company} ${JSON.stringify([rowKey(head), ...lists])}`;
}

/**
 * The core's result, and each filled field's problem by its path, e.g. `options.0.averagePrice`;
 * a change row's running total is `changes.1`.
 */
export function issuesByPath(input: EarningsPerShareInput) {
  const calculated = calculateEarningsPerShare(input);
  const issues = new Map<string, EarningsPerShareFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues)
    if (code !== "required") issues.set(path.join("."), code);
  return { calculated, issues };
}
