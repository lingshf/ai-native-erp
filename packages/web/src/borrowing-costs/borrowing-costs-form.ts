import {
  type BorrowingCostsExpenditure,
  type BorrowingCostsFieldCode,
  type BorrowingCostsGeneralRow,
  type BorrowingCostsInput,
  calculateBorrowingCosts,
  MAX_EXPENDITURES,
  MAX_GENERAL_ROWS,
} from "@erp/core/contracts/borrowing-costs";

// FAMA-50 (D1149): FA-25's form as the page holds it and what the page derives from it without
// React: the core input, the business key and the issues by path. Rows carry a key for React and
// the focus; the core input and the ✦ request have none. The interruption is null when both of
// its months are blank (D1149: either both or neither).

export type GeneralRow = BorrowingCostsGeneralRow & { readonly id: number };
export type ExpenditureRow = BorrowingCostsExpenditure & { readonly id: number };
export type FormField =
  | "start"
  | "end"
  | "interruptionFrom"
  | "interruptionTo"
  | "principal"
  | "rate"
  | "idleYield";
export interface BorrowingCostsForm extends Readonly<Record<FormField, string>> {
  readonly abnormal: boolean;
  readonly general: readonly GeneralRow[];
  readonly expenditures: readonly ExpenditureRow[];
}
/** A form before its rows have keys: the empty page and the sample. */
export type UnkeyedForm = Omit<BorrowingCostsForm, "general" | "expenditures"> & {
  readonly general: readonly BorrowingCostsGeneralRow[];
  readonly expenditures: readonly BorrowingCostsExpenditure[];
};
export type RowList = "general" | "expenditures";

/** Each row list's bounds: general borrowings 0 to 3, expenditures 1 to 5 (D1149). */
export const rowBounds = {
  general: { min: 0, max: MAX_GENERAL_ROWS },
  expenditures: { min: 1, max: MAX_EXPENDITURES },
} as const satisfies Record<RowList, { min: number; max: number }>;
export const blankRows = {
  general: { principal: "", rate: "" },
  expenditures: { month: "", amount: "" },
} as const;

/** A new page: one empty expenditure row and no general borrowing. */
export const emptyForm: UnkeyedForm = {
  start: "",
  end: "",
  interruptionFrom: "",
  interruptionTo: "",
  abnormal: false,
  principal: "",
  rate: "",
  idleYield: "",
  general: [],
  expenditures: [blankRows.expenditures],
};

/** Teaching sample FA-25 (FAMA-50), the same numbers as `@erp/core/textbook` `fa25Inputs`. */
export const fa25Form: UnkeyedForm = {
  start: "1",
  end: "12",
  interruptionFrom: "5",
  interruptionTo: "8",
  abnormal: true,
  principal: "2000000.00",
  rate: "6",
  idleYield: "0.25",
  general: [
    { principal: "3000000.00", rate: "8" },
    { principal: "2000000.00", rate: "5" },
  ],
  expenditures: [
    { month: "1", amount: "1500000.00" },
    { month: "4", amount: "1000000.00" },
    { month: "9", amount: "1500000.00" },
  ],
};

const withoutId = <Row extends { readonly id: number }>({ id: _key, ...row }: Row) => row;

/** Exactly what the core and ✦ receive: no row keys, and null for a blank interruption. */
export function coreInput(form: BorrowingCostsForm): BorrowingCostsInput {
  const { interruptionFrom: from, interruptionTo: to, abnormal } = form;
  return {
    start: form.start,
    end: form.end,
    interruption: from === "" && to === "" ? null : { from, to, abnormal },
    specific: { principal: form.principal, rate: form.rate, idleYield: form.idleYield },
    general: form.general.map(withoutId),
    expenditures: form.expenditures.map(withoutId),
  };
}

/** "5", "5.0" and "5.00" as one value (hundredths), so "09" and "9" too; else as typed. */
function normalised(value: string) {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/u.exec(value);
  if (!match) return value;
  const [, whole = "0", fraction = ""] = match;
  return `${BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"))}`;
}
const inHundredths = (values: readonly string[]) => values.map(normalised);

/**
 * The business key (S59 rule 11): the company and every input normalised — months and amounts
 * alike in hundredths, rates in hundredths of a percent, the interruption as null or its three
 * parts, rows in input order. It only normalises text; it never calls the calculation.
 */
export function businessKey(company: string, input: BorrowingCostsInput): string {
  const { interruption: stop, specific } = input;
  return `${company} ${JSON.stringify([
    inHundredths([input.start, input.end]),
    stop && [...inHundredths([stop.from, stop.to]), stop.abnormal],
    inHundredths([specific.principal, specific.rate, specific.idleYield]),
    input.general.map((row) => inHundredths([row.principal, row.rate])),
    input.expenditures.map((row) => inHundredths([row.month, row.amount])),
  ])}`;
}

/**
 * The core's result — computed here once per render, claims included (S62 rule 30) — and each
 * filled field's problem by its path, e.g. `expenditures.2.month` or `specific.idleYield`. An
 * empty field is not marked, except the interruption month left blank beside a filled one.
 */
export function issuesByPath(input: BorrowingCostsInput) {
  const calculated = calculateBorrowingCosts(input);
  const issues = new Map<string, BorrowingCostsFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues)
    if (code !== "required" || path[0] === "interruption") issues.set(path.join("."), code);
  return { calculated, issues };
}
