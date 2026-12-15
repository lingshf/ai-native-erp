import type { Account } from "@erp/core/domain";
import {
  ACCRUAL_BASIS_MAX,
  ACCRUAL_NAME_MAX,
  ACCRUAL_PERIOD,
  type AccrualAccountCode,
  type AccrualIssue,
  type AccrualKind,
  type AccrualRequest,
} from "@erp/core/contracts/accrual";

// FG32-B §2–§3 (D1208): an accrual's own fields, its two derived dates, then its two accounts.
// Every field issue is reported at once, so the form marks all of them.

const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const monthStart = (period: string, offset: number) => {
  const [year = 0, month = 1] = period.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + offset, 1));
};
/** §2: the last day of M, when A is dated. */
export const accrualDateOf = (period: string) =>
  isoDay(new Date(monthStart(period, 1).getTime() - 86_400_000));
/** §2: the first day of M+1 (December's is next January's), when R is dated. */
export const reversalDateOf = (period: string) => isoDay(monthStart(period, 1));

/** §2: every field but the accounts. */
export function accrualFieldIssues(request: AccrualRequest): AccrualIssue[] {
  const issues: AccrualIssue[] = [];
  if (request.kind === null) issues.push({ path: "kind", code: "kind" });
  const name = request.name.trim();
  if (name.length === 0 || name.length > ACCRUAL_NAME_MAX)
    issues.push({ path: "name", code: "name" });
  const basis = request.basis.trim();
  if (basis.length === 0 || basis.length > ACCRUAL_BASIS_MAX)
    issues.push({ path: "basis", code: "basis" });
  const amount = request.amountMinor;
  if (!Number.isSafeInteger(amount) || amount < 1)
    issues.push({ path: "amountMinor", code: "amount" });
  if (!ACCRUAL_PERIOD.test(request.period)) issues.push({ path: "period", code: "period" });
  return issues;
}

type Side = "balance" | "pl";
type ReportGroups = Readonly<Partial<Record<Account["category"], readonly string[]>>>;
/** §2: the category and report groups each side of each kind may use. */
const allowedGroups: Readonly<Record<AccrualKind, Readonly<Record<Side, ReportGroups>>>> = {
  expense: {
    balance: { LIABILITY: ["payables", "otherLiabilities"] },
    pl: { EXPENSE: ["costOfSales", "operatingExpense", "otherExpense"] },
  },
  revenue: {
    balance: { ASSET: ["receivables", "otherAssets"] },
    pl: { REVENUE: ["sales", "otherRevenue"] },
  },
};

/** The first §3 rule the account breaks; undefined when it may take the side. */
function accountIssue(
  kind: AccrualKind,
  side: Side,
  account: Account | undefined,
): AccrualAccountCode | undefined {
  if (!account) return "account_missing";
  if (!account.active) return "account_inactive";
  if (account.controlModule !== null || account.purpose !== "general") return "account_control";
  if (!account.manualAllowed) return "account_manual";
  const fits = allowedGroups[kind][side][account.category]?.includes(account.reportGroup);
  return fits && account.contraOf === null ? undefined : "account_kind";
}

/** §3: both accounts, the P&L account failing as a duplicate when it names the balance one. */
export function accrualAccountIssues(
  kind: AccrualKind,
  request: Pick<AccrualRequest, "balanceAccount" | "plAccount">,
  found: ReadonlyMap<string, Account>,
): AccrualIssue[] {
  const { balanceAccount, plAccount } = request;
  const balance = accountIssue(kind, "balance", found.get(balanceAccount));
  const pl =
    plAccount === balanceAccount
      ? "account_duplicate"
      : accountIssue(kind, "pl", found.get(plAccount));
  return [
    ...(balance ? [{ path: "balanceAccount" as const, code: balance }] : []),
    ...(pl ? [{ path: "plAccount" as const, code: pl }] : []),
  ];
}
