import type { BankMatchRule } from "@erp/core/contracts/bank-matching";
import type { MatchableLine, MatchCandidate } from "./bank-matching.ts";

// FG26-B §5, §7: the match rows of migration 037 and the journal lines matching reads. Validity is
// the view `bank_valid_matches` only (§5); nothing here re-derives it.

export interface BankMatchRow {
  readonly id: string;
  readonly statementId: string;
  readonly lineNo: number;
  readonly entryId: string;
  readonly journalLineNo: number;
  readonly rule: Extract<BankMatchRule, "reference" | "amountDate" | "manual">;
  readonly dayGap: number;
  readonly crossPeriodConfirmed: boolean;
  readonly createdAt: string;
}
export interface StoredBankMatch {
  readonly id: string;
  readonly statementId: string;
  readonly lineNo: number;
  readonly rule: BankMatchRule;
  readonly entryId: string | null;
  readonly journalLineNo: number | null;
  readonly dayGap: number;
  /** In `bank_valid_matches`. */
  readonly valid: boolean;
}
/** The account and dates one statement's matching and reconciliation work within. */
export interface BankMatchScope {
  readonly statementId: string;
  readonly bankAccount: string;
  readonly accountCode: string;
  readonly startDate: string;
  readonly endDate: string;
  /** The start date of the account's first not voided statement (§5 candidates, §7 `T_out`). */
  readonly reconcileFrom: string;
}
/** A journal line on the bank account and whether §5 lets it be matched now. */
export interface BankJournalLine {
  readonly line: MatchCandidate;
  readonly candidate: boolean;
}
/** §7 in minor units; null when SQLite's integer sum overflowed. */
export interface ReconciliationSums {
  readonly bEnd: bigint;
  readonly tOut: bigint;
  readonly tAhead: bigint;
}
/** An outstanding journal line; `settled` when it was reversed or is a reversal (§6). */
export interface OutstandingLine extends MatchCandidate {
  readonly settled: boolean;
}
/** A line's adjustment whose BANK entry is not reversed. */
export interface StandingBankAdjustment {
  readonly lineNo: number;
  readonly id: string;
}
/** The last outstanding line of the page before: date, then entry id, then line number. */
export interface OutstandingAfter {
  readonly date: string;
  readonly entryId: string;
  readonly lineNo: number;
}
/** Dates from `from` to `to`, both included. */
export interface DateWindow {
  readonly from: string;
  readonly to: string;
}
/** The last candidate of the page before: day gap, then date, entry id and line number. */
export interface CandidateAfter extends OutstandingAfter {
  readonly dayGap: number;
}
/** §5 one line's manual candidates: its amount, gaps from its date, after `after`. */
export interface CandidatePageQuery extends DateWindow {
  readonly amountMinor: number;
  /** FG26-C §6: amounts exactly one minor unit from `amountMinor` instead of equal to it. */
  readonly offByCent?: boolean;
  readonly lineDate: string;
  readonly after: CandidateAfter | null;
}

export interface BankMatchRepository {
  /** The start date of the account's first not voided statement, or null without one. */
  reconcileFrom(company: string, bankAccount: string): Promise<string | null>;
  /** The statement's lines without a valid match and without an unreversed BANK entry (§6). */
  unmatchedBankLines(company: string, statementId: string): Promise<readonly MatchableLine[]>;
  /** §5 candidates on the account dated in the window. */
  bankMatchCandidates(
    company: string,
    accountCode: string,
    window: DateWindow,
  ): Promise<readonly MatchCandidate[]>;
  /** At most `limit` of the query's candidates, by day gap, date, entry id and line number. */
  bankCandidatePage(
    company: string,
    accountCode: string,
    query: CandidatePageQuery,
    limit: number,
  ): Promise<readonly MatchCandidate[]>;
  bankJournalLine(
    company: string,
    accountCode: string,
    entryId: string,
    lineNo: number,
  ): Promise<BankJournalLine | null>;
  bankMatch(company: string, id: string): Promise<StoredBankMatch | null>;
  /** The statement's valid matches, by line number. */
  validBankMatches(company: string, statementId: string): Promise<readonly StoredBankMatch[]>;
  /** Lines whose match lost validity without being unmatched, and with no valid match since. */
  invalidatedBankLines(company: string, statementId: string): Promise<readonly number[]>;
  /** The line's adjustments whose BANK entry is not reversed (§6 `reverse_required`). */
  liveBankAdjustments(company: string, statementId: string, lineNo: number): Promise<string[]>;
  /** Every line's adjustments whose BANK entry is not reversed, by line number then id. */
  standingBankAdjustments(
    company: string,
    statementId: string,
  ): Promise<readonly StandingBankAdjustment[]>;
  insertBankMatches(company: string, rows: readonly BankMatchRow[]): Promise<void>;
  insertBankUnmatch(company: string, matchId: string, at: string): Promise<void>;
  reconciliationSums(company: string, scope: BankMatchScope): Promise<ReconciliationSums | null>;
  /** The journal lines `T_out` sums, in (date, entry id, line number) order. */
  outstandingBankLines(
    company: string,
    scope: BankMatchScope,
    after: OutstandingAfter | null,
    limit: number,
  ): Promise<readonly OutstandingLine[]>;
}
