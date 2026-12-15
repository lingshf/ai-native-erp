// FLAKE-14, WORKER-READY-01: everything a worker needs to answer requests. `entry.ts` imports
// this module in the background right after `ready`, so executor startup does not wait for any
// worker to compile the application module graph. A reader that cannot load it is replaced on
// its first request (D952); the writer verifies the schema first, in `schema-check.ts`.
import { createHash, randomUUID } from "node:crypto";
import {
  MasterDataService,
  TradeMasterService,
  TradeDocumentService,
  TradeQuoteService,
  InventoryService,
  FxService,
  TaxSettlementService,
  FxRevaluationService,
  CostingPostingService,
  BankStatementService,
  DeferralScheduleService,
  AccrualService,
  type AccrualReversalFailureLog,
  type AccrualReversalTrigger,
  DimensionService,
  JournalService,
  BusinessEventService,
  ReportService,
  ManagementAccountingService,
  SegmentsService,
  InsightsService,
  BudgetService,
  VarianceService,
  PeriodCloseService,
  AiContextService,
  TextbookGeneratorService,
  CashForecastService,
  applicationLanes,
  type ApplicationServices,
} from "@erp/core/application";
import { InventoryCountService } from "@erp/core/application/inventory-counts";
import { createMasterDataStore } from "../storage/master-data.ts";
import { journalTools } from "../storage/journals.ts";
import { safeWorkerError, type WorkerConfiguration } from "./protocol.ts";

export { applicationLanes, safeWorkerError };

/** FG26-A §3: the bank file's identity is the SHA-256 of its canonical text. */
const sha256Hex = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");

/** FG32-B §4 D1209 ②: a failed automatic R, as one safe JSON line like the worker's other errors. */
const logAccrualReversalFailure: AccrualReversalFailureLog = (failure) => {
  console.error(JSON.stringify({ errorType: "AccrualReversalFailure", ...failure }));
};

export interface WorkerServices {
  services: ApplicationServices;
  close(): Promise<void>;
}

/** Opens the worker's store (the file itself is opened by the first transaction). */
export function createWorkerServices(config: WorkerConfiguration): WorkerServices {
  const store = createMasterDataStore({ filename: config.filename, readonly: !config.writer });
  const journals = new JournalService(store, journalTools);
  const tradeDocs = new TradeDocumentService(store, journals, journalTools);
  const accrual = new AccrualService(store, journals, journalTools, logAccrualReversalFailure);
  // FG32-B §4 D1209 ②: opening a month (period close or maintenance) posts the R due in it.
  const reverseDue: AccrualReversalTrigger = (company, month) => accrual.reverseDue(company, month);
  const masterData = new MasterDataService(store, undefined, reverseDue);
  const cashForecast = new CashForecastService(store, journalTools);
  const bankStatement = new BankStatementService(store, journalTools, sha256Hex, journals);
  const deferralSchedule = new DeferralScheduleService(store, journals, journalTools);
  const services: ApplicationServices = {
    trade: new TradeMasterService(store),
    tradeDocs,
    tradeQuotes: new TradeQuoteService(store, tradeDocs, journalTools),
    inventory: new InventoryService(store),
    inventoryCounts: new InventoryCountService(store, journals, journalTools),
    fx: new FxService(store),
    tax: new TaxSettlementService(store, journals, journalTools),
    fxRevaluation: new FxRevaluationService(store, journals, journalTools),
    costingPosting: new CostingPostingService(store, journals, journalTools),
    bankStatement,
    deferralSchedule,
    accrual,
    masterData,
    dimensions: new DimensionService(store),
    journals,
    events: new BusinessEventService(store, journalTools),
    reports: new ReportService(store),
    managementAccounting: new ManagementAccountingService(store),
    segments: new SegmentsService(store, { id: randomUUID }),
    insights: new InsightsService(store),
    budgets: new BudgetService(store),
    variance: new VarianceService(store, journals, journalTools),
    closing: new PeriodCloseService(store, journalTools, reverseDue),
    aiContext: new AiContextService(store, journalTools, {
      settlement: tradeDocs,
      action: tradeDocs,
      cashForecast,
      bankStatement,
      deferralSchedule,
    }),
    textbook: new TextbookGeneratorService(
      store,
      {
        ...{ masterData, journals, trade: new TradeMasterService(store), tradeDocs },
        ...{ dimensions: new DimensionService(store), budgets: new BudgetService(store) },
      },
      { id: randomUUID },
    ),
    cashForecast,
  };
  return { services, close: () => store.close() };
}
