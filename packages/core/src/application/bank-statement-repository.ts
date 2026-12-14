import type { BankStatementStatus } from "@erp/core/contracts/bank-statement";
import type { BankAdjustmentRepository } from "./bank-adjustment-repository.ts";
import type { BankMatchRepository } from "./bank-match-repository.ts";
import type { MasterDataRepository } from "./master-data.ts";

// FG26-A §8: the rows of migration 037 the import, list, detail and void read and write. Amounts
// stay in minor units here; the service formats them for the wire.

export interface BankAccountRow {
  readonly id: string;
  readonly accountCode: string;
  readonly name: string;
  readonly commandKey: string;
  readonly createdAt: string;
}
/** The facts a statement command is compared on (§4 `command_reused`). */
export interface BankStatementFacts {
  readonly bankAccount: string;
  readonly number: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly openingMinor: number;
  readonly closingMinor: number;
  readonly fileSha256: string;
  readonly replacesNumber: string | null;
}
export interface BankStatementRow extends BankStatementFacts {
  readonly id: string;
  readonly commandKey: string;
  readonly lineCount: number;
  readonly createdAt: string;
}
export interface StoredBankStatement extends BankStatementRow {
  /** From the statement's latest event: none or `reopened` is open. */
  readonly status: BankStatementStatus;
}
export interface BankStatementLineRow {
  readonly lineNo: number;
  readonly date: string;
  readonly amountMinor: number;
  readonly reference: string;
  readonly description: string;
  readonly bankRef: string;
}
/** The last row of the page before: statements come latest start date first, then id descending. */
export interface BankStatementsAfter {
  readonly startDate: string;
  readonly id: string;
}

export interface BankStatementRepository {
  bankAccounts(company: string): Promise<readonly BankAccountRow[]>;
  bankAccount(company: string, id: string): Promise<BankAccountRow | null>;
  bankAccountByCode(company: string, accountCode: string): Promise<BankAccountRow | null>;
  insertBankAccount(company: string, row: BankAccountRow): Promise<void>;
  bankStatement(company: string, id: string): Promise<StoredBankStatement | null>;
  /** The account's not voided statement with the latest start date (§4 continuity, void). */
  latestBankStatement(company: string, bankAccount: string): Promise<StoredBankStatement | null>;
  /** Any statement of the account, voided ones included, already uses the number. */
  bankStatementNumberTaken(company: string, bankAccount: string, number: string): Promise<boolean>;
  /** A not voided statement of the account has a file with this SHA-256. */
  bankStatementFileTaken(company: string, bankAccount: string, sha256: string): Promise<boolean>;
  /** The given bank refs a not voided statement of the account already holds. */
  bankRefsTaken(
    company: string,
    bankAccount: string,
    bankRefs: readonly string[],
  ): Promise<readonly string[]>;
  /** Σ(debit − credit) of the account's journal lines dated before `day`, exact as text. */
  ledgerBalanceBefore(company: string, accountCode: string, day: string): Promise<bigint>;
  /** A valid match or an adjustment whose BANK entry is not reversed (§4 `void_blocked`). */
  bankStatementHasLiveWork(company: string, id: string): Promise<boolean>;
  insertBankStatement(
    company: string,
    row: BankStatementRow,
    lines: readonly BankStatementLineRow[],
  ): Promise<void>;
  insertBankStatementVoid(company: string, id: string, at: string): Promise<void>;
  bankStatementsPage(
    company: string,
    bankAccount: string,
    after: BankStatementsAfter | null,
    limit: number,
  ): Promise<readonly StoredBankStatement[]>;
  bankStatementLines(
    company: string,
    id: string,
    offset: number,
    limit: number,
  ): Promise<readonly BankStatementLineRow[]>;
}

/** Kept out of MasterDataRepository like the cost posting port, so cold-start subpaths stay narrow. */
export type BankStatementScope = MasterDataRepository &
  BankStatementRepository &
  BankMatchRepository &
  BankAdjustmentRepository;
export interface BankStatementStore {
  read<T>(work: (repository: BankStatementScope) => Promise<T>): Promise<T>;
  write<T>(work: (repository: BankStatementScope) => Promise<T>): Promise<T>;
}
