import type { AccrualEntryView, AccrualKind } from "@erp/core/contracts/accrual";
import { DomainError, type JournalDraft, formatMinor } from "@erp/core/domain";
import { type AccrualEntryRole, accrualEntryIds, accrualSourceRef } from "./accrual-keys.ts";
import type { AccrualContext } from "./accrual-repository.ts";
import type { JournalPreview } from "./journals.ts";

// FG32-B §4 (D1208): the ACCRUE journals of one accrual — A posts it, R or V reverses A through
// the correction chain. Previews are rehearsals: they write A (and R) in a write transaction,
// keep the plans and roll the whole transaction back with `AccrualRollback`.

/**
 * Rolls back the write transaction that throws it and hands its `result` to the service, which
 * catches only this class. A preview ends with it, and so does a confirm found stale after it
 * wrote its journals (§4 ⑥), so neither leaves a row, a seal or a write sequence behind.
 */
export class AccrualRollback<T> extends DomainError {
  readonly result: T;
  constructor(result: T) {
    super("CONFLICT");
    this.result = result;
  }
}

/** Runs `work` on the write lane, answering with what a rollback carried or what it returned. */
export async function withRollback<T>(write: () => Promise<T>): Promise<T> {
  try {
    return await write();
  } catch (error) {
    if (error instanceof AccrualRollback) return error.result as T;
    throw error;
  }
}

/** What A says about the accrual: everything the lines of A, R and V are derived from. */
export interface AccrualFacts {
  readonly id: string;
  readonly kind: AccrualKind;
  readonly name: string;
  readonly amountMinor: number;
  readonly balanceAccount: string;
  readonly plAccount: string;
}

/** §2: an expense debits the P&L account and credits the liability; revenue the other way. */
function accrualLines(facts: AccrualFacts) {
  const amount = formatMinor(facts.amountMinor, 2);
  const line = (account: string, debit: string, credit: string) => ({
    ...{ account, debit, credit, dimensions: {}, suspense: null },
  });
  const [debit, credit] =
    facts.kind === "expense"
      ? [facts.plAccount, facts.balanceAccount]
      : [facts.balanceAccount, facts.plAccount];
  return [line(debit, amount, ""), line(credit, "", amount)];
}

export interface PlannedAccrualEntry {
  readonly ids: ReturnType<typeof accrualEntryIds>;
  readonly preview: JournalPreview;
}
/** The ACCRUE journal of one role: A posts the accrual; R and V reverse `originalId`. */
export async function planAccrualEntry(
  ctx: AccrualContext,
  company: string,
  facts: AccrualFacts,
  entry: { readonly role: AccrualEntryRole; readonly date: string; readonly originalId?: string },
): Promise<PlannedAccrualEntry> {
  const ids = accrualEntryIds(ctx.tools.hash, company, facts.id, entry.role);
  const { date, originalId = null } = entry;
  const draft: JournalDraft = {
    ...{ id: ids.journalId, revision: 0, sourceRef: accrualSourceRef(facts.id, entry.role), date },
    ...{ documentDate: date, taxDate: date, memo: facts.name, kind: "normal" },
    operation: originalId ? "reverse" : "journal",
    originalId,
    headerDimensions: {},
    lines: originalId ? [] : accrualLines(facts),
  };
  const preview = await ctx.journals.adapter("ACCRUE").plan(ctx.repo, company, draft, []);
  return { ids, preview };
}

/** §4 ⑦: a derived id already taken is reported, never overwritten or retried. */
export async function accrualIdsTaken(
  ctx: AccrualContext,
  company: string,
  id: string,
  roles: readonly AccrualEntryRole[],
): Promise<boolean> {
  for (const role of roles) {
    const { journalId, receiptKey } = accrualEntryIds(ctx.tools.hash, company, id, role);
    if ((await ctx.repo.journalReceipt(company, receiptKey)) !== null) return true;
    if ((await ctx.repo.journalEntry(company, journalId)) !== null) return true;
    if (await ctx.repo.journalSourceExists(company, accrualSourceRef(id, role))) return true;
  }
  return false;
}

export const commitAccrualEntry = (ctx: AccrualContext, planned: PlannedAccrualEntry) =>
  ctx.journals.commit(ctx.repo, planned.preview, planned.ids.receiptKey);

/** The planned journal's date and lines: what a fingerprint covers (no derived id). */
export function plannedFacts(planned: PlannedAccrualEntry) {
  const lines = planned.preview.plan.journals.flatMap((journal) =>
    journal.lines.map(({ account, debit, credit }) => [account, debit, credit]),
  );
  const debit = planned.preview.plan.journals.reduce((sum, journal) => sum + journal.debit, 0);
  return [planned.preview.plan.date, lines, debit];
}

/** The planned lines with each account's name, as the preview layer shows them. */
export async function entryView(
  ctx: AccrualContext,
  company: string,
  planned: PlannedAccrualEntry,
): Promise<AccrualEntryView> {
  const lines = planned.preview.plan.journals.flatMap((journal) => journal.lines);
  const codes = [...new Set(lines.map((line) => line.account))];
  const accounts = await ctx.repo.accountsByCodes(company, codes);
  const names = new Map(accounts.map((account) => [account.code, account.name]));
  return {
    date: planned.preview.plan.date,
    lines: lines.map((line) => ({
      account: line.account,
      name: names.get(line.account) ?? "",
      debitMinor: line.debit,
      creditMinor: line.credit,
    })),
  };
}
