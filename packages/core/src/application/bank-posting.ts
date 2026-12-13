import type { JournalDraft } from "@erp/core/domain";
import { formatMinor } from "@erp/core/domain";
import type { BankPostingPreview } from "@erp/core/contracts/bank-closing";
import type { BankStatementContext } from "./bank-statement-import.ts";
import { money } from "./bank-statement-shared.ts";
import { v4shape } from "./costing-posting-keys.ts";
import type { JournalPreview, JournalService, JournalTools } from "./journals.ts";

// FG26-C §6: what adjustments, corrections and their reversals share — every id derived from the
// command, the D1194 source refs, the BANK draft and its preview. Every header field comes from
// the command, so a preview and its confirm plan the same draft and fingerprint.

export interface BankPostingContext extends BankStatementContext {
  readonly journals: JournalService;
}
type Hash = JournalTools["hash"];

/** The journal and receipt a command writes, each named by company and the command's key. */
export const bankJournalIds = (hash: Hash, company: string, key: string) => ({
  journalId: v4shape(hash(["bank-journal-id-v1", company, key])),
  receiptKey: v4shape(hash(["bank-receipt-key-v1", company, key])),
});

export type BankEntryRole = "adj" | "corr";
/** D1194: a line's first BANK entry ends in its role; each later one adds its ordinal. */
export function bankSourceRef(
  statementId: string,
  lineNo: number,
  role: BankEntryRole,
  ordinal: number,
) {
  const ref = `BANK:${statementId}:${lineNo}:${role}`;
  return ordinal === 1 ? ref : `${ref}:${ordinal}`;
}
/** D1194: a reversal keeps its adjustment's ordinal — `…:adj:2` becomes `…:rev:2`. */
export const reversalSourceRef = (adjustmentRef: string) =>
  adjustmentRef.replace(/:(?:adj|corr)(?=$|:\d+$)/u, ":rev");

export interface BankDraftHeader {
  readonly id: string;
  readonly sourceRef: string;
  readonly date: string;
  readonly memo: string;
}
/** One side of a two-line BANK entry: the account debited and the account credited. */
export interface BankEntrySides {
  readonly debit: string;
  readonly credit: string;
  readonly amountMinor: number;
}

function bankDraft(
  header: BankDraftHeader,
  originalId: string | null,
  lines: JournalDraft["lines"],
): JournalDraft {
  const { id, sourceRef, date, memo } = header;
  return {
    ...{ id, revision: 0, sourceRef, date, documentDate: date, taxDate: date, memo },
    kind: "normal",
    operation: originalId ? "reverse" : "journal",
    originalId,
    headerDimensions: {},
    lines,
  };
}

export function entryDraft(header: BankDraftHeader, sides: BankEntrySides): JournalDraft {
  const amount = formatMinor(sides.amountMinor, 2);
  const line = (account: string, debit: string, credit: string) => ({
    account,
    debit,
    credit,
    dimensions: {},
    suspense: null,
  });
  return bankDraft(header, null, [line(sides.debit, amount, ""), line(sides.credit, "", amount)]);
}

export const reversalDraft = (header: BankDraftHeader, originalId: string) =>
  bankDraft(header, originalId, []);

export const planBankDraft = (ctx: BankPostingContext, company: string, draft: JournalDraft) =>
  ctx.journals.adapter("BANK").plan(ctx.repo, company, draft, []);

/** The preview fingerprint: the command plus the planner's own fingerprint of the ledger state. */
export const bankPreviewFingerprint = (hash: Hash, key: string, planFingerprint: string) =>
  hash(["bank-posting-preview-v1", key, planFingerprint]);

/** The planned lines with each account's name, as the page shows them before approval. */
export async function wirePreview(
  ctx: BankPostingContext,
  company: string,
  preview: JournalPreview,
  facts: Pick<BankPostingPreview, "date" | "dayGap" | "fingerprint">,
): Promise<BankPostingPreview> {
  const planned = preview.plan.journals.flatMap((journal) => journal.lines);
  const codes = [...new Set(planned.map((line) => line.account))];
  const names = new Map(
    (await ctx.repo.accountsByCodes(company, codes)).map((account) => [account.code, account.name]),
  );
  const side = (minor: number) => (minor === 0 ? "" : money(minor));
  return {
    ...facts,
    sourceRef: preview.plan.sourceRef,
    lines: planned.map((line) => ({
      account: line.account,
      name: names.get(line.account) ?? "",
      debit: side(line.debit),
      credit: side(line.credit),
    })),
  };
}

/** §6: a derived id that is already taken is reported, never overwritten. */
export async function bankIdsTaken(
  ctx: BankPostingContext,
  company: string,
  ids: { readonly journalId: string; readonly receiptKey: string; readonly sourceRef: string },
) {
  return (
    (await ctx.repo.journalReceipt(company, ids.receiptKey)) !== null ||
    (await ctx.repo.journalEntry(company, ids.journalId)) !== null ||
    (await ctx.repo.journalSourceExists(company, ids.sourceRef))
  );
}
