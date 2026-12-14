import type { Account } from "@erp/core/domain";
import {
  DEFERRAL_MAX_PERIODS,
  DEFERRAL_NAME_MAX,
  type DeferralAccountCode,
  type DeferralIssue,
  type DeferralKind,
  type DeferralScheduleRequest,
} from "@erp/core/contracts/deferral-schedule";
import { deferralMonthCount } from "./deferral-split.ts";

// FG32-A §2–§3 (D1197): a schedule's own fields, then its two accounts. Every issue is reported
// at once, so the form marks all of them; the source (§4) is checked only once these pass.

const isoDate = /^\d{4}-\d{2}-\d{2}$/u;
/** A real calendar day in `YYYY-MM-DD`; "2026-02-30" is not one. */
function calendarDate(value: string): boolean {
  if (!isoDate.test(value)) return false;
  const day = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === value;
}

function dateIssues(startDate: string, endDate: string): DeferralIssue[] {
  const start = calendarDate(startDate);
  const end = calendarDate(endDate);
  const issues: DeferralIssue[] = [];
  if (!start) issues.push({ path: "startDate", code: "start_date" });
  if (!end) issues.push({ path: "endDate", code: "end_date" });
  if (!start || !end) return issues;
  if (startDate > endDate) return [{ path: "endDate", code: "date_order" }];
  if (deferralMonthCount(startDate, endDate) > DEFERRAL_MAX_PERIODS)
    return [{ path: "endDate", code: "too_many_periods" }];
  return [];
}

/** §2: every field but the accounts and the source. */
export function deferralFieldIssues(request: DeferralScheduleRequest): DeferralIssue[] {
  const issues: DeferralIssue[] = [];
  if (request.kind === null) issues.push({ path: "kind", code: "kind" });
  if (request.method === null) issues.push({ path: "method", code: "method" });
  const name = request.name.trim();
  if (name.length === 0 || name.length > DEFERRAL_NAME_MAX)
    issues.push({ path: "name", code: "name" });
  const total = request.totalMinor;
  if (!Number.isSafeInteger(total) || total < 1) issues.push({ path: "totalMinor", code: "total" });
  return [...issues, ...dateIssues(request.startDate, request.endDate)];
}

type Side = "balance" | "pl";
type ReportGroups = Readonly<Partial<Record<Account["category"], readonly string[]>>>;
/** §2: the category and report groups each side of each kind may use. */
const allowedGroups: Readonly<Record<DeferralKind, Readonly<Record<Side, ReportGroups>>>> = {
  prepaid: {
    balance: { ASSET: ["prepayments"] },
    pl: { EXPENSE: ["costOfSales", "operatingExpense", "otherExpense"] },
  },
  deferred: {
    balance: { LIABILITY: ["otherLiabilities"] },
    pl: { REVENUE: ["sales", "otherRevenue"] },
  },
};

/** The first §3 rule the account breaks; undefined when it may take the side. */
function accountIssue(
  kind: DeferralKind,
  side: Side,
  account: Account | undefined,
): DeferralAccountCode | undefined {
  if (!account) return "account_missing";
  if (!account.active) return "account_inactive";
  if (account.controlModule !== null || account.purpose !== "general") return "account_control";
  if (!account.manualAllowed) return "account_manual";
  const fits = allowedGroups[kind][side][account.category]?.includes(account.reportGroup);
  return fits && account.contraOf === null ? undefined : "account_kind";
}

/** §3: both accounts, the P&L account failing as a duplicate when it names the balance one. */
export function deferralAccountIssues(
  kind: DeferralKind,
  request: Pick<DeferralScheduleRequest, "balanceAccount" | "plAccount">,
  found: ReadonlyMap<string, Account>,
): DeferralIssue[] {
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
