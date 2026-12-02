import type { BudgetActualDto, BudgetViewDto } from "@erp/core/contracts/management-accounting";
import { formatDecimal } from "../decimal-format.ts";
import { MasterDataFailure } from "../master-data-client.ts";
import type { Language } from "../ui/index.ts";
import type { BudgetText } from "./budget-labels.ts";

export type BudgetGroup = BudgetViewDto["accounts"][number]["reportGroup"];
export const budgetGroups: readonly BudgetGroup[] = [
  "sales",
  "otherRevenue",
  "costOfSales",
  "operatingExpense",
  "otherExpense",
];
/** What the user typed per account code; an empty cell means "no budget". */
export type BudgetDraft = Readonly<Record<string, string>>;
type Measure = BudgetActualDto["totals"]["profit"];

/** One table line: every budgetable account, then accounts that only have actual activity. */
export type BudgetLine = {
  code: string;
  name: string;
  reportGroup: BudgetGroup;
  budgetable: boolean;
  measure: Measure | undefined;
};

export function budgetLines(view: BudgetViewDto, actual: BudgetActualDto): BudgetLine[] {
  const measures = new Map(actual.rows.map((row) => [row.code, row]));
  const lines: BudgetLine[] = view.accounts.map((account) => ({
    ...account,
    budgetable: true,
    measure: measures.get(account.code),
  }));
  const listed = new Set(lines.map((line) => line.code));
  for (const row of actual.rows)
    if (!listed.has(row.code)) lines.push({ ...row, budgetable: false, measure: row });
  return lines.sort((a, b) => a.code.localeCompare(b.code));
}

export function savedDraft(view: BudgetViewDto): BudgetDraft {
  return Object.fromEntries(view.rows.map((row) => [row.account, row.amount]));
}

/** "15000", "15000.0" and "15000.00" are one amount; blank stays blank. */
function canonical(value: string | undefined): string {
  const text = (value ?? "").trim();
  if (!/^\d+(\.\d*)?$/u.test(text)) return text;
  return text
    .replace(/^0+(?=\d)/u, "")
    .replace(/(\.\d*?)0+$/u, "$1")
    .replace(/\.$/u, "");
}

export function changedCodes(saved: BudgetDraft, draft: BudgetDraft): string[] {
  const codes = new Set([...Object.keys(saved), ...Object.keys(draft)]);
  return [...codes].filter((code) => canonical(saved[code]) !== canonical(draft[code]));
}

/** The `PUT` rows: budgetable accounts in table order whose cell is not blank. */
export function saveRows(view: BudgetViewDto, draft: BudgetDraft) {
  return view.accounts
    .map((account) => ({ account: account.code, amount: (draft[account.code] ?? "").trim() }))
    .filter((row) => row.amount !== "");
}

/** A signed contract decimal grouped by language, with a real minus sign. */
export function budgetNumber(value: string, language: Language): string {
  const negative = value.startsWith("-");
  return `${negative ? "−" : ""}${formatDecimal(negative ? value.slice(1) : value, language)}`;
}

export function rateText(rate: string | null, language: Language, t: BudgetText): string {
  return rate === null ? t("budget.none") : budgetNumber(rate, language);
}

export function isConflict(error: unknown): boolean {
  return error instanceof MasterDataFailure && error.status === 409;
}

const rules = ["not_budget_account", "duplicate", "amount", "too_many_rows"] as const;

/** Field errors of a rejected save, each named by the account it was sent for. */
export function saveIssues(error: unknown, sent: readonly { account: string }[], t: BudgetText) {
  if (!(error instanceof MasterDataFailure) || error.status !== 400 || !error.detail) return [];
  return error.detail.fieldErrors.map((field) => {
    const rule = rules.find((name) => field.messageKey === `api.error.budget.${name}`);
    const index = Number(/^rows\.(\d+)/u.exec(field.path)?.[1]);
    const account = sent[index]?.account ?? field.path;
    return rule ? t(`budget.rule.${rule}`, { account }) : `${field.path}: ${field.messageKey}`;
  });
}
