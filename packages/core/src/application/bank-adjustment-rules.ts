import type { Account } from "@erp/core/domain";
import type {
  BankAdjustmentKind,
  BankPostingInvalidReason,
} from "@erp/core/contracts/bank-closing";
import type { BankStatementScope } from "./bank-statement-repository.ts";

// FG26-C §6: the rules an adjustment or correction is held to before anything is planned — the
// counter account, the 1-cent correction amount, and the posting date.

type CounterReason = Extract<BankPostingInvalidReason, `counter_${string}`>;

/** The category `counter_kind` asks for, or null when any category will do. */
function wantedCategory(kind: BankAdjustmentKind, lineAmountMinor: number) {
  if (kind === "fee") return "EXPENSE";
  if (kind === "interest") return lineAmountMinor > 0 ? "REVENUE" : "EXPENSE";
  return null;
}

/** §6, in the order the task book lists them: active, manual, not control, not the bank, kind. */
export function counterRefusal(
  counter: Account,
  kind: BankAdjustmentKind,
  lineAmountMinor: number,
  bankAccountCode: string,
): CounterReason | null {
  if (!counter.active) return "counter_inactive";
  if (!counter.manualAllowed) return "counter_manual";
  if (counter.purpose === "control" || counter.controlModule !== null) return "counter_control";
  if (counter.code === bankAccountCode) return "counter_self";
  const category = wantedCategory(kind, lineAmountMinor);
  return category === null || counter.category === category ? null : "counter_kind";
}

/** §6: the correction c = line − voucher, signed; only ±1 minor unit is a correction. */
export function correctionMinor(lineAmountMinor: number, voucherAmountMinor: number) {
  const correction = lineAmountMinor - voucherAmountMinor;
  return Math.abs(correction) === 1 ? correction : null;
}

/** `checkedJournalDraft` refuses a memo longer than this many UTF-16 units. */
const JOURNAL_MEMO_UNITS = 200;

/**
 * The entry's memo: the line's reference (or bank ref) and description, as imported. A valid line
 * can be up to 300 characters, so a longer memo is cut at a character boundary and ends in "…";
 * the line itself keeps its full text.
 */
export function adjustmentMemo(reference: string, description: string): string {
  const memo = `${reference} ${description}`.trim();
  if (memo.length <= JOURNAL_MEMO_UNITS) return memo;
  let kept = "";
  for (const character of memo) {
    if (kept.length + character.length > JOURNAL_MEMO_UNITS - 1) break;
    kept += character;
  }
  return `${kept}…`;
}

export type PostingDate =
  | { readonly date: string }
  | { readonly reason: Extract<BankPostingInvalidReason, "date_before_line" | "period_closed"> };

async function openOn(repo: BankStatementScope, company: string, day: string) {
  return (await repo.period(company, day.slice(0, 7)))?.status === "open";
}

/**
 * §6: `asked` when its period is open; else `anchor` when its period is open; else the first day
 * of the earliest open period after it. A closed period is never reopened (`period_closed`).
 */
async function postingDate(
  repo: BankStatementScope,
  company: string,
  anchor: string,
  asked: string | undefined,
): Promise<PostingDate> {
  if (asked !== undefined)
    return (await openOn(repo, company, asked)) ? { date: asked } : { reason: "period_closed" };
  if (await openOn(repo, company, anchor)) return { date: anchor };
  const month = await repo.firstOpenPeriodAfter(company, anchor.slice(0, 7));
  return month === null ? { reason: "period_closed" } : { date: `${month}-01` };
}

/** An adjustment or correction is dated from its line, never before it. */
export function adjustmentDate(
  repo: BankStatementScope,
  company: string,
  lineDate: string,
  asked: string | undefined,
): Promise<PostingDate> {
  if (asked !== undefined && asked < lineDate)
    return Promise.resolve({ reason: "date_before_line" });
  return postingDate(repo, company, lineDate, asked);
}

/**
 * D1177 ⑤: a reversal is dated from the entry it reverses. A user date earlier than the latest
 * of the correction chain is left to the planner's own `journalError("date", "correction")`.
 */
export const reversalDate = (
  repo: BankStatementScope,
  company: string,
  entryDate: string,
  asked: string | undefined,
) => postingDate(repo, company, entryDate, asked);
