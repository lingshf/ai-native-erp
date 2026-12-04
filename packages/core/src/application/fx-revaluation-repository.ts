// FX-07 (fx design §7, §13.4): the reads and writes of revaluation runs. Object reads are set-based
// (one query per scope, independent of the number of items); run reads are by key or keyset page.
import type { FxUnrealizedRow } from "./trade-fx-settlement-repository.ts";

export type FxRevaluationScope = "items" | "cash" | "gl";
export type FxRevaluationObjectKind = "item" | "account";

/** A control segment's original-currency remaining, in dimension-key order. */
export interface FxRevaluationSegment {
  readonly dimensionKey: string;
  readonly remainingMinor: number;
}
/** A foreign open item as of D: original-currency remaining and H remaining + U (§7.1). */
export interface FxRevaluationItemRow {
  readonly itemId: string;
  readonly currency: string;
  readonly side: "AP" | "AR";
  readonly kind: "invoice" | "advance" | "credit";
  readonly controlAccount: string;
  readonly balanceTxnMinor: number;
  readonly balanceAccMinor: number;
  readonly segments: readonly FxRevaluationSegment[];
}
/** A foreign account as of D: debit-positive original-currency and GL balances. */
export interface FxRevaluationAccountRow {
  readonly account: string;
  readonly currency: string;
  readonly balanceTxnMinor: number;
  readonly balanceAccMinor: number;
}

export interface FxRevaluationRunRow {
  readonly runId: string;
  readonly scope: FxRevaluationScope;
  readonly revaluationDate: string;
  readonly accountingDate: string;
  readonly boundarySequence: number;
  /** The original run a cancel run cancels; null for an original run. */
  readonly cancels: string | null;
  readonly settingsRevision: number;
  readonly recordedAt: string;
}
/** A run with the cancel run that cancelled it, if any, and its journals in posting order. */
export interface FxRevaluationRunView extends FxRevaluationRunRow {
  readonly cancelledBy: string | null;
  readonly journalIds: readonly string[];
}
/** FX-13b (D828): a listed run with its object count and posted gain and loss (signed: a cancel
 * run carries its target's count and the negated totals). */
export interface FxRevaluationRunListItem extends FxRevaluationRunView {
  readonly objectCount: number;
  readonly gainMinor: number;
  readonly lossMinor: number;
}

/** AI-12 (D894): a run's lines of one currency and rate, with their gain and loss (a cancel run
 * carries its target's counts and rates and the negated gain and loss). */
export interface FxRevaluationCurrencyTotal {
  readonly currency: string;
  readonly lineCount: number;
  readonly rateE8: number;
  readonly factor: number;
  readonly validFrom: string;
  readonly version: number;
  readonly gainMinor: number;
  readonly lossMinor: number;
}

/** One fx_revaluation_lines row: the object, the closing rate and the amounts (D793). */
export interface FxRevaluationLineRow {
  readonly objectKind: FxRevaluationObjectKind;
  readonly objectId: string;
  readonly currency: string;
  readonly balanceTxnMinor: number;
  readonly validFrom: string;
  readonly version: number;
  readonly rateE8: number;
  readonly factor: number;
  readonly targetAccMinor: number;
  readonly beforeAccMinor: number;
  readonly deltaAccMinor: number;
}

/** What one run writes, in one transaction; a cancel run writes no lines. */
export interface FxRevaluationRows {
  readonly run: FxRevaluationRunRow;
  readonly lines: readonly FxRevaluationLineRow[];
  readonly unrealized: readonly FxUnrealizedRow[];
  readonly journalIds: readonly string[];
}

export interface FxRevaluationPageQuery {
  readonly limit: number;
  readonly cursor?: string;
}
export interface FxRevaluationPage<T> {
  readonly items: readonly T[];
  readonly nextCursor: string | null;
}

/** One read of the `items` scope at D (FX-11): the objects and what the guard checks on them. */
export interface FxRevaluationItemScan {
  /** Foreign items open at D with their segments, ascending. */
  readonly items: readonly FxRevaluationItemRow[];
  /** Open items with a settlement or action dated after D, ascending. */
  readonly later: readonly string[];
  /** Foreign items booked up to D without H₀ (fx_item_amounts), ascending. */
  readonly missingSources: readonly string[];
}

export interface FxRevaluationRepository {
  fxRevaluationItemScan(company: string, date: string): Promise<FxRevaluationItemScan>;
  /** Foreign cash accounts with a journal line up to `date`, by account. */
  fxRevaluationAccounts(company: string, date: string): Promise<FxRevaluationAccountRow[]>;
  /** Every run of a scope, original and cancel. */
  fxRevaluationScopeRuns(
    company: string,
    scope: FxRevaluationScope,
  ): Promise<FxRevaluationRunView[]>;
  fxRevaluationRun(company: string, runId: string): Promise<FxRevaluationRunView | null>;
  /** Runs newest first by recorded_at; the cursor is the last run id returned. */
  fxRevaluationRunsPage(
    company: string,
    scope: FxRevaluationScope | null,
    query: FxRevaluationPageQuery,
  ): Promise<FxRevaluationPage<FxRevaluationRunListItem>>;
  /** A run's lines by object id; the cursor is the last object id returned. */
  fxRevaluationLinesPage(
    company: string,
    runId: string,
    query: FxRevaluationPageQuery,
  ): Promise<FxRevaluationPage<FxRevaluationLineRow>>;
  /** Objects of a run with a journal after its boundary sequence (§7.4), ascending. */
  fxRevaluationInUse(company: string, run: FxRevaluationRunRow): Promise<string[]>;
  /** The U entries a run wrote. */
  fxRevaluationUnrealized(company: string, runId: string): Promise<FxUnrealizedRow[]>;
  /** Listed objects whose latest effective revaluation is on or after `date`, with that date. */
  fxRevaluedObjects(
    company: string,
    date: string,
    objects: { readonly itemIds: readonly string[]; readonly accounts: readonly string[] },
  ): Promise<{ readonly objects: readonly string[]; readonly date: string } | null>;
  /** The highest journal_entries.sequence of the company, 0 when none. */
  journalSequenceMax(company: string): Promise<number>;
  /** Inserts in foreign-key order: run, lines, journal links, U entries. */
  insertFxRevaluation(company: string, rows: FxRevaluationRows): Promise<void>;
  /** AI-12: one run with its list totals (the list's CTE, D877), or null. */
  fxRevaluationRunTotals(company: string, runId: string): Promise<FxRevaluationRunListItem | null>;
  /** AI-12: a run's lines per currency and rate, by currency. */
  fxRevaluationCurrencyTotals(
    company: string,
    runId: string,
  ): Promise<FxRevaluationCurrencyTotal[]>;
}
