import type { ActivityCostingInputs } from "@erp/core/contracts/activity-costing";
import type {
  ActivityCostingAccounts,
  CostingAccounts,
  CostingLineRole,
  CostingSourceType,
  ProcessCostingAccounts,
  ProcessCostingMethod,
} from "@erp/core/contracts/costing-posting";
import type { JobCostingInputs } from "@erp/core/contracts/job-costing";
import type { ProcessCostingInputs } from "@erp/core/contracts/process-costing";
import type { DimensionMap } from "@erp/core/domain";
import type { MasterDataRepository } from "./master-data.ts";

// GL-COST-01 §6: the rows of migration 036, as the cost posting service reads and writes them.
// GL-COST-02 §6: a process run keeps its method beside the inputs, in the same columns.
// GL-COST-03 §5: an activity run keeps its inputs and its work in process and pool accounts.

interface RunRowBase {
  readonly runId: string;
  readonly sourceRef: string;
  readonly period: string;
  readonly accountingDate: string;
  readonly commandKey: string;
  readonly recordedAt: string;
}
export interface JobCostingRunRow extends RunRowBase {
  readonly sourceType: "jobCosting";
  /** The normalized MA-15 inputs the command key was taken over. */
  readonly inputs: JobCostingInputs;
  readonly accounts: CostingAccounts;
}
export interface ProcessCostingRunRow extends RunRowBase {
  readonly sourceType: "processCosting";
  readonly method: ProcessCostingMethod;
  /** The normalized MA-8 inputs the command key was taken over. */
  readonly inputs: ProcessCostingInputs;
  readonly accounts: ProcessCostingAccounts;
}
export interface ActivityCostingRunRow extends RunRowBase {
  readonly sourceType: "activityCosting";
  /** The normalized MA-7 inputs the command key was taken over. */
  readonly inputs: ActivityCostingInputs;
  readonly accounts: ActivityCostingAccounts;
}
export type CostingPostingRunRow = JobCostingRunRow | ProcessCostingRunRow | ActivityCostingRunRow;
export interface CostingPostingJournalRow {
  readonly role: "posting" | "reversal";
  readonly journalId: string;
  readonly commandKey: string;
}
export type CostingPostingStoredRun = CostingPostingRunRow & {
  /** The posting journal, then the reversal once there is one. */
  readonly journals: readonly CostingPostingJournalRow[];
};
/** One line of the cost subledger snapshot, identical to the posted journal's line. */
export interface CostingSnapshotRow {
  readonly lineNo: number;
  readonly role: CostingLineRole;
  readonly account: string;
  readonly debitMinor: number;
  readonly creditMinor: number;
  readonly dimensions: DimensionMap;
}
/** The last row of the page before: runs come newest date first, then by run id descending. */
export interface CostingRunsAfter {
  readonly accountingDate: string;
  readonly runId: string;
}
export interface CostingPostingRows {
  readonly run: CostingPostingRunRow;
  readonly lines: readonly CostingSnapshotRow[];
  readonly journalId: string;
}

export interface CostingPostingRepository {
  /** The run under the unique key company + source type + batch number + period. */
  costingPostingRunByKey(
    company: string,
    sourceType: CostingSourceType,
    sourceRef: string,
    period: string,
  ): Promise<CostingPostingStoredRun | null>;
  costingPostingRun(company: string, runId: string): Promise<CostingPostingStoredRun | null>;
  costingPostingLines(company: string, runId: string): Promise<readonly CostingSnapshotRow[]>;
  costingPostingRunsPage(
    company: string,
    after: CostingRunsAfter | null,
    limit: number,
  ): Promise<readonly CostingPostingStoredRun[]>;
  /** Run, line snapshot and posting link; the journal itself is already written. */
  insertCostingPosting(company: string, rows: CostingPostingRows): Promise<void>;
  insertCostingReversal(
    company: string,
    runId: string,
    journalId: string,
    commandKey: string,
  ): Promise<void>;
  /** Whether any company already holds a receipt under this key (the key is unique store-wide). */
  costingReceiptKeyTaken(key: string): Promise<boolean>;
}

/**
 * The repository a store transaction hands to cost posting work. Kept out of MasterDataRepository,
 * like the INV-17 count port (D806), so the narrow cold-start subpaths never reach a contracts module.
 */
export type CostingPostingScope = MasterDataRepository & CostingPostingRepository;
export interface CostingPostingStore {
  read<T>(work: (repository: CostingPostingScope) => Promise<T>): Promise<T>;
  write<T>(work: (repository: CostingPostingScope) => Promise<T>): Promise<T>;
}
