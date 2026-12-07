import {
  checkedJournalId,
  formatMinor,
  type Account,
  type JournalCorrection,
  type JournalEntry,
} from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import type { AiInterpretRequest } from "./index.ts";

export const JOURNAL_ENTRY_MAX_ACCOUNTS = 40;
export const JOURNAL_ENTRY_MAX_CHAIN = 10;

type AccountSummary = Pick<Account, "code" | "name" | "category" | "normalSide" | "contraOf"> & {
  readonly debit: string;
  readonly credit: string;
};
/**
 * AI-14 `journalEntry` (AI epic §2.1, D981): the only keys sent for this scope. One posted journal
 * summarised per account in the company's accounting currency. Never its source ref, memo,
 * dimensions, line roles, FX details, posting time, AI label, or any journal or event id.
 */
export interface JournalEntryContext {
  readonly scope: "journalEntry";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly currency: string;
  readonly entry: {
    readonly date: string;
    readonly kind: JournalEntry["kind"];
    readonly role: JournalEntry["role"];
    readonly module: string | null;
    readonly debit: string;
    readonly credit: string;
    readonly lineCount: number;
  };
  /** By code ascending, at most 40; `omittedAccounts` counts the rest. */
  readonly accounts: readonly AccountSummary[];
  readonly omittedAccounts: number;
  /**
   * The correction that produced this entry (if any), then its later corrections; by date, then
   * that order; at most 10 of `chainTotal`.
   */
  readonly chain: readonly {
    readonly operation: JournalCorrection["operation"];
    readonly date: string;
  }[];
  readonly chainTotal: number;
  readonly hasBusinessEvent: boolean;
}

export function acceptsJournalEntry({ scope }: AiInterpretRequest): boolean {
  if (scope.kind !== "journalEntry") return false;
  try {
    checkedJournalId(scope.journalId);
    return true;
  } catch {
    return false;
  }
}

/** Debit and credit minor totals per account code, in code order. */
export function summarizeAccounts(lines: JournalEntry["lines"]) {
  const totals = new Map<string, { debit: number; credit: number }>();
  for (const line of lines) {
    const total = totals.get(line.account) ?? { debit: 0, credit: 0 };
    total.debit += line.debit;
    total.credit += line.credit;
    totals.set(line.account, total);
  }
  return [...totals.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([code, total]) => ({ code, ...total }));
}

type ChainLink = Pick<JournalCorrection, "operation" | "date">;

/**
 * A correction's output records its operation and date, the same as its incoming
 * `journal_corrections` row, so a reversal's own link needs no extra read (AC2).
 */
export function journalChainLinks(
  entry: Pick<JournalEntry, "operation" | "date">,
  later: readonly JournalCorrection[],
): ChainLink[] {
  const incoming =
    entry.operation === "journal" ? [] : [{ operation: entry.operation, date: entry.date }];
  return [...incoming, ...later];
}

/** The chain's first ten by date; `Array.prototype.sort` is stable, so ties keep chain order. */
function chainSummary(chain: readonly ChainLink[]) {
  return [...chain]
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .slice(0, JOURNAL_ENTRY_MAX_CHAIN)
    .map(({ operation, date }) => ({ operation, date }));
}

/**
 * An unknown journal, one of another company, or a draft (drafts are not journal entries) is the
 * detail endpoint's NOT_FOUND. Posting guarantees every line's account exists.
 */
export async function readJournalEntryContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<JournalEntryContext> {
  if (input.scope.kind !== "journalEntry") throw new TypeError("journalEntry scope expected");
  const { company, scope } = input;
  const entry = required(await repo.journalEntry(company, scope.journalId));
  const { currency, scale } = required(await repo.company(company));
  const chain = journalChainLinks(entry, await repo.journalChain(company, entry.id));
  const businessEvent = await repo.journalBusinessEvent(company, entry.id);
  const totals = summarizeAccounts(entry.lines);
  const listed = totals.slice(0, JOURNAL_ENTRY_MAX_ACCOUNTS);
  const accounts = new Map(
    (
      await repo.accountsByCodes(
        company,
        listed.map((total) => total.code),
      )
    ).map((account) => [account.code, account]),
  );
  const money = (minor: number) => formatMinor(minor, scale);
  return {
    scope: "journalEntry",
    teaching: input.teaching,
    language: input.language,
    currency,
    entry: {
      date: entry.date,
      kind: entry.kind,
      role: entry.role,
      module: entry.module,
      debit: money(entry.debit),
      credit: money(entry.credit),
      lineCount: entry.lines.length,
    },
    accounts: listed.map((total) => {
      const { code, name, category, normalSide, contraOf } = required(
        accounts.get(total.code) ?? null,
      );
      const amounts = { debit: money(total.debit), credit: money(total.credit) };
      return { code, name, category, normalSide, contraOf, ...amounts };
    }),
    omittedAccounts: totals.length - listed.length,
    chain: chainSummary(chain),
    chainTotal: chain.length,
    hasBusinessEvent: businessEvent !== null,
  };
}

/** What the model is told about this scope; ai-interpret.ts adds the shared rules. */
export const journalEntryInstructions = [
  "Interpret the posted journal entry in `context.entry` and `context.accounts` for an accounting",
  "student, in plain text only. Start with one sentence on what the entry records and its debit",
  "and credit totals, then explain each listed account: what was debited or credited and why,",
  "from its `category`, `normalSide` and `contraOf` (a contra account follows its own normal",
  "side). Mention an `adjusting` kind or a `reversal` role. When `omittedAccounts` is above 0, say",
  "that many accounts are not listed. `chain` lists the correction that produced this entry, if",
  "any, then its later corrections (at most 10 of `chainTotal`). Do not guess the source document, memo or parties; they are not sent. Amounts",
  "are decimal strings in `currency`.",
].join(" ");

/** AI-14 (D981): the registry entry; one journal, cut internally to 40 accounts and 10 links. */
export const journalEntryScope = {
  accepts: acceptsJournalEntry,
  read: readJournalEntryContext,
  rows: () => 1,
  maxRows: 1,
};
