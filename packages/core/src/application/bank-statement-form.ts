import type { BankStatementForm, BankStatementIssue } from "@erp/core/contracts/bank-statement";
import {
  csvTotals,
  decimalMinor,
  isCalendarDay,
  type ParsedCsv,
  parseStatementCsv,
  withinAmountTotal,
} from "./bank-statement-csv.ts";

// FG26-A §3–§4 step 1 and 2: the six form fields, the file, `amount_total` and `balance_mismatch`.
// Nothing here reads the ledger; the continuity and duplicate checks follow in bank-statement-checks.

const NUMBER = /^[ -~]{1,40}$/u;

/** The form as checked: each value is null when its own field is invalid. */
export interface CheckedStatementForm {
  readonly number: string | null;
  readonly replacesNumber: string | null;
  readonly startDate: string | null;
  readonly endDate: string | null;
  readonly openingMinor: bigint | null;
  readonly closingMinor: bigint | null;
  readonly csv: ParsedCsv;
  readonly issues: readonly BankStatementIssue[];
}

/** §3: the form fields, then the file and its lines, then `amount_total` and `balance_mismatch`. */
export function checkStatementForm(form: BankStatementForm): CheckedStatementForm {
  const issues: BankStatementIssue[] = [];
  const number = numberField(form.number, "number", issues);
  const replacing = form.replacesNumber;
  const replacesNumber =
    replacing === undefined ? null : numberField(replacing, "replacesNumber", issues);
  const startDate = dayField(form.startDate, "startDate", issues);
  const endDate = dayField(form.endDate, "endDate", issues);
  const ordered = startDate !== null && endDate !== null;
  if (ordered && startDate > endDate) issues.push({ code: "date_order", field: "endDate" });
  const openingMinor = amountField(form.opening, "opening", issues);
  const closingMinor = amountField(form.closing, "closing", issues);
  const csv = parseStatementCsv(form.csv, ordered ? { startDate, endDate } : null);
  issues.push(...csv.issues, ...balanceIssues(csv, openingMinor, closingMinor));
  return { number, replacesNumber, startDate, endDate, openingMinor, closingMinor, csv, issues };
}

function numberField(
  value: string,
  field: "number" | "replacesNumber",
  issues: BankStatementIssue[],
): string | null {
  if (NUMBER.test(value)) return value;
  issues.push({ code: "number_format", field });
  return null;
}

function dayField(
  value: string,
  field: "startDate" | "endDate",
  issues: BankStatementIssue[],
): string | null {
  if (isCalendarDay(value)) return value;
  issues.push({ code: "date_format", field });
  return null;
}

function amountField(
  value: string,
  field: "opening" | "closing",
  issues: BankStatementIssue[],
): bigint | null {
  const minor = decimalMinor(value);
  if (minor === null) issues.push({ code: "amount_format", field });
  return minor;
}

/** §3 `amount_total`, then §4 step 2: opening + Σ line amounts must equal closing. */
function balanceIssues(
  csv: ParsedCsv,
  opening: bigint | null,
  closing: bigint | null,
): BankStatementIssue[] {
  const totals = csv.lines.length ? csvTotals(csv.lines) : null;
  const figures = [opening, closing, totals?.deposits, totals?.withdrawals];
  const known = figures.filter((value): value is bigint => typeof value === "bigint");
  if (!withinAmountTotal(...known)) return [{ code: "amount_total" }];
  if (totals === null || opening === null || closing === null) return [];
  const balanced = opening + totals.deposits + totals.withdrawals === closing;
  return balanced ? [] : [{ code: "balance_mismatch", field: "closing" }];
}
