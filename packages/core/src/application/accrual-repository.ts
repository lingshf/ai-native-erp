import type { AccrualKind, AccrualOutcome } from "@erp/core/contracts/accrual";
import type { JournalService, JournalTools } from "./journals.ts";
import type { MasterDataRepository } from "./master-data.ts";

// FG32-B §6 (D1208): the rows of migration 039 as the accrual service reads and writes them.
// Both tables are append-only; an accrual with no settlement row is pending (D1209).

export interface AccrualRow {
  readonly id: string;
  readonly kind: AccrualKind;
  readonly name: string;
  readonly basis: string;
  readonly amountMinor: number;
  readonly period: string;
  readonly accrualDate: string;
  readonly reversalDate: string;
  readonly balanceAccount: string;
  readonly plAccount: string;
  readonly accrualEntryId: string;
  /** The hash of the client's command key (D1049 ⑥), 64 hex digits. */
  readonly commandKey: string;
  readonly fingerprint: string;
  readonly createdAt: string;
}
export interface AccrualSettlementRow {
  readonly accrualId: string;
  readonly outcome: AccrualOutcome;
  readonly entryId: string;
  readonly commandKey: string;
  readonly fingerprint: string;
  readonly createdAt: string;
}
export interface StoredAccrual extends AccrualRow {
  readonly settlement: (AccrualSettlementRow & { readonly date: string }) | null;
}
/** The last row of the page before: newest first, then by id descending. */
export interface AccrualsAfter {
  readonly createdAt: string;
  readonly id: string;
}

export interface AccrualRepository {
  accrual(company: string, id: string): Promise<StoredAccrual | null>;
  accrualSettlementByCommand(
    company: string,
    commandKey: string,
  ): Promise<AccrualSettlementRow | null>;
  accrualsPage(
    company: string,
    after: AccrualsAfter | null,
    limit: number,
  ): Promise<readonly StoredAccrual[]>;
  accrualPendingCount(company: string): Promise<number>;
  /** §4 ④: an unvoided accrual of the same period carries this (trimmed) name. */
  accrualNameTaken(company: string, period: string, name: string): Promise<boolean>;
  insertAccrual(company: string, row: AccrualRow): Promise<void>;
  insertAccrualSettlement(company: string, row: AccrualSettlementRow): Promise<void>;
}

/** Kept out of MasterDataRepository like the deferral port (D806); only the control is in. */
export type AccrualScope = MasterDataRepository & AccrualRepository;
export interface AccrualStore {
  read<T>(work: (repository: AccrualScope) => Promise<T>): Promise<T>;
  write<T>(work: (repository: AccrualScope) => Promise<T>): Promise<T>;
}
export interface AccrualContext {
  readonly repo: AccrualScope;
  readonly journals: JournalService;
  readonly tools: JournalTools;
}
