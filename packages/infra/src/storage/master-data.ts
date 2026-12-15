import type {
  BankAdjustmentRepository,
  BankMatchRepository,
  BankStatementRepository,
  BankStatementStore,
  CostingPostingRepository,
  CostingPostingStore,
  DeferralScheduleRepository,
  DeferralScheduleStore,
  AccrualRepository,
  AccrualStore,
  MasterDataRepository,
} from "@erp/core/application";
import { DomainError } from "@erp/core/domain";
import { StorageError } from "@erp/core/application/storage";
import type {
  InventoryCountRepository,
  InventoryCountStore,
} from "@erp/core/application/inventory-counts";
import { Queue } from "./queue.ts";
import { sqliteBackend } from "./sqlite.ts";
import { storageError } from "./errors.ts";
import { inspectSchema } from "./migrations.ts";
import { dimensionRepository } from "./dimensions.ts";
import { journalRepository } from "./journals.ts";
import { aiOriginRepository } from "./ai-origins.ts";
import { businessRepository } from "./business-events.ts";
import { reportRepository } from "./reports.ts";
import { managementAccountingRepository } from "./management-accounting.ts";
import { insightsRepository } from "./insights-reads.ts";
import { budgetRepository } from "./ma-budgets.ts";
import { segmentsRepository } from "./ma-segments.ts";
import { periodCloseRepository } from "./period-close.ts";
import { tradeRepository } from "./trade-master.ts";
import { tradeDocumentRepository } from "./trade-documents.ts";
import { tradeQuoteRepository } from "./trade-quotes.ts";
import { tradeQuoteListSummaries } from "./trade-quote-list-summary.ts";
import { inventoryPageRepository } from "./inventory-page.ts";
import { tradeReportingRepository } from "./trade-reporting.ts";
import { inventoryRepository } from "./inventory-repository.ts";
import { taxSettlementRepository } from "./tax-settlement-writes.ts";
import { fxRatesRepository } from "./fx-rates.ts";
import { fxTradeAmountsRepository } from "./fx-trade-amounts.ts";
import { fxSettlementRepository } from "./fx-settlement-amounts.ts";
import { fxRevaluationRepository } from "./fx-revaluation.ts";
import { costingPostingRepository } from "./costing-postings.ts";
import { bankStatementRepository } from "./bank-statements.ts";
import { bankMatchRepository } from "./bank-matches.ts";
import { bankAdjustmentRepository } from "./bank-adjustments.ts";
import { deferralScheduleRepository } from "./deferral-schedules.ts";
import { accrualRepository } from "./accruals.ts";
import { companyRepository } from "./master-data-companies.ts";
import { accountRepository } from "./master-data-accounts.ts";
import { periodRepository } from "./master-data-periods.ts";
import { configHistoryRepository } from "./master-data-history.ts";
import { inventoryCountRepository } from "./inventory-count-repository.ts";
import type { Connection, SqliteStorageConfig } from "./types.ts";

/** Every port a store transaction hands out; cost postings and bank statements stay outside MasterDataRepository. */
type StoreRepository = MasterDataRepository &
  InventoryCountRepository &
  CostingPostingRepository &
  BankStatementRepository &
  BankMatchRepository &
  BankAdjustmentRepository &
  DeferralScheduleRepository &
  AccrualRepository;

export function masterDataRepository(db: Connection): StoreRepository {
  // Spread order defines Object.keys order: the ten composed repositories first, then
  // the master-data groups in their original order (companies, accounts, periods, history).
  return {
    ...tradeRepository(db),
    ...tradeDocumentRepository(db),
    ...tradeQuoteRepository(db),
    ...tradeQuoteListSummaries(db),
    ...inventoryPageRepository(db),
    ...tradeReportingRepository(db),
    ...inventoryRepository(db),
    ...taxSettlementRepository(db),
    ...fxRatesRepository(db),
    ...fxTradeAmountsRepository(db),
    ...fxSettlementRepository(db),
    ...fxRevaluationRepository(db),
    ...costingPostingRepository(db),
    ...bankStatementRepository(db),
    ...bankMatchRepository(db),
    ...bankAdjustmentRepository(db),
    ...deferralScheduleRepository(db),
    ...accrualRepository(db),
    ...dimensionRepository(db),
    ...journalRepository(db),
    ...aiOriginRepository(db),
    ...businessRepository(db),
    ...reportRepository(db),
    ...managementAccountingRepository(db),
    ...insightsRepository(db),
    ...budgetRepository(db),
    ...segmentsRepository(db),
    ...periodCloseRepository(db),
    ...companyRepository(db),
    ...accountRepository(db),
    ...periodRepository(db),
    ...configHistoryRepository(db),
    ...inventoryCountRepository(db),
  };
}
export function createMasterDataStore(
  config: SqliteStorageConfig,
): InventoryCountStore &
  CostingPostingStore &
  BankStatementStore &
  DeferralScheduleStore &
  AccrualStore & { close(): Promise<void> } {
  const backend = sqliteBackend(config);
  const queue = new Queue();
  const inflight = new Set<Promise<unknown>>();
  let closed = false;
  function run<T>(write: boolean, work: (repo: StoreRepository) => Promise<T>): Promise<T> {
    if (closed) return Promise.reject(new StorageError("CLOSED"));
    async function transaction(): Promise<T> {
      const release = await queue.acquire();
      let db: Connection | undefined;
      let begun = false;
      let destroy = false;
      try {
        db = await backend.acquire(!write, false);
        await db.begin();
        begun = true;
        await inspectSchema(db, false);
        const result = await work(masterDataRepository(db));
        await db.commit();
        begun = false;
        return result;
      } catch (error) {
        if (begun && db) {
          try {
            await db.rollback();
          } catch {
            destroy = true;
            throw new StorageError("STORAGE_FAILURE");
          }
        }
        if (error instanceof DomainError) throw error;
        throw storageError(error);
      } finally {
        try {
          await db?.release(destroy);
        } finally {
          release();
        }
      }
    }
    const operation = transaction();
    inflight.add(operation);
    void operation.then(
      () => inflight.delete(operation),
      () => inflight.delete(operation),
    );
    return operation;
  }
  return {
    read: (work) => run(false, work),
    write: (work) => run(true, work),
    async close() {
      closed = true;
      queue.close();
      await Promise.allSettled([...inflight]);
      await backend.close();
    },
  };
}
