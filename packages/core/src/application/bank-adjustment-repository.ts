import type { BankAdjustmentKind, BankUnmatchedLine } from "@erp/core/contracts/bank-closing";
import type { BankLineMatch } from "@erp/core/contracts/bank-matching";
import type { ReconciliationSums } from "./bank-match-repository.ts";
import type { StoredBankStatement } from "./bank-statement-repository.ts";

// FG26-C §6, §7: the adjustment, reversal and statement event rows of migration 037. Validity is
// still the view `bank_valid_matches` only (§5).

export interface BankAdjustmentRow {
  readonly id: string;
  readonly statementId: string;
  readonly lineNo: number;
  readonly kind: BankAdjustmentKind;
  readonly counterAccount: string;
  readonly entryId: string;
  /** The command hash a retry is compared on (§6 `command_reused`). */
  readonly fingerprint: string;
}
export interface StoredBankAdjustment extends BankAdjustmentRow {
  /** The BANK entry's date and source ref. */
  readonly date: string;
  readonly sourceRef: string;
  /** The match the entry brought, as a replayed confirm returns it. */
  readonly match: BankLineMatch;
  readonly reversal: { readonly entryId: string; readonly fingerprint: string } | null;
}
/** The `adjustment` / `correction` match a BANK entry brings; `voucher` only for a correction. */
export interface BankAdjustmentMatchRow {
  readonly id: string;
  readonly statementId: string;
  readonly lineNo: number;
  readonly rule: "adjustment" | "correction";
  readonly voucher: { readonly entryId: string; readonly journalLineNo: number } | null;
  readonly adjustmentEntryId: string;
  readonly dayGap: number;
  readonly crossPeriodConfirmed: boolean;
  readonly createdAt: string;
}
export interface BankInvalidLine {
  readonly number: string;
  readonly lineNo: number;
}
export type BankStatementEvent =
  | { readonly kind: "completed"; readonly snapshot: ReconciliationSums }
  | { readonly kind: "reopened"; readonly reason: string };

export interface BankAdjustmentRepository {
  bankAdjustment(company: string, id: string): Promise<StoredBankAdjustment | null>;
  /** Every adjustment ever written on the line, reversed ones included (D1194 ordinal). */
  bankLineAdjustmentCount(company: string, statementId: string, lineNo: number): Promise<number>;
  /** The earliest open period after `month` (YYYY-MM), or null. */
  firstOpenPeriodAfter(company: string, month: string): Promise<string | null>;
  insertBankAdjustment(company: string, row: BankAdjustmentRow): Promise<void>;
  insertBankAdjustmentMatch(company: string, row: BankAdjustmentMatchRow): Promise<void>;
  insertBankAdjustmentReversal(
    company: string,
    adjustmentId: string,
    reversal: { readonly entryId: string; readonly fingerprint: string },
  ): Promise<void>;
  /** §7: the statement's lines without a valid match, by line number. */
  bankLinesWithoutValidMatch(
    company: string,
    statementId: string,
  ): Promise<readonly BankUnmatchedLine[]>;
  /** §7 `previous_open`: a not voided, not completed statement of the account starts earlier. */
  earlierOpenStatement(company: string, bankAccount: string, before: string): Promise<boolean>;
  /** §7 `previous_invalid`: at most `limit` invalidated lines of earlier statements. */
  earlierInvalidLines(
    company: string,
    bankAccount: string,
    before: string,
    limit: number,
  ): Promise<readonly BankInvalidLine[]>;
  /** The account's not voided statement completed last, by start date (§7 `reopen_not_latest`). */
  latestCompletedStatement(
    company: string,
    bankAccount: string,
  ): Promise<StoredBankStatement | null>;
  insertBankStatementEvent(
    company: string,
    statementId: string,
    event: BankStatementEvent,
    at: string,
  ): Promise<void>;
}
