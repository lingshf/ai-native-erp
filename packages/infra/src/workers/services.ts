// FLAKE-14: everything a worker needs to answer requests. `entry.ts` imports this module in
// the writer before `ready` (to verify the schema) and in a reader in the background right after
// `ready`, so executor startup does not wait for every reader to compile the application and
// storage module graph. A reader that cannot load it is replaced on its first request (D952).
import { randomUUID } from "node:crypto";
import {
  MasterDataService,
  TradeMasterService,
  TradeDocumentService,
  TradeQuoteService,
  InventoryService,
  FxService,
  TaxSettlementService,
  FxRevaluationService,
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
  applicationLanes,
  type ApplicationServices,
} from "@erp/core/application";
import { InventoryCountService } from "@erp/core/application/inventory-counts";
import { createSqliteStorage } from "../storage/index.ts";
import { createMasterDataStore } from "../storage/master-data.ts";
import { journalTools } from "../storage/journals.ts";
import { safeWorkerError, type WorkerConfiguration } from "./protocol.ts";

export { applicationLanes, safeWorkerError };

export interface WorkerServices {
  services: ApplicationServices;
  close(): Promise<void>;
}

/** The writer checks the schema before it reports `ready` (D930). */
export async function verifySchema(filename: string): Promise<void> {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.verifySchema();
  } finally {
    await storage.close();
  }
}

/** Opens the worker's store (the file itself is opened by the first transaction). */
export function createWorkerServices(config: WorkerConfiguration): WorkerServices {
  const store = createMasterDataStore({ filename: config.filename, readonly: !config.writer });
  const journals = new JournalService(store, journalTools);
  const tradeDocs = new TradeDocumentService(store, journals, journalTools);
  const masterData = new MasterDataService(store);
  const services: ApplicationServices = {
    trade: new TradeMasterService(store),
    tradeDocs,
    tradeQuotes: new TradeQuoteService(store, tradeDocs, journalTools),
    inventory: new InventoryService(store),
    inventoryCounts: new InventoryCountService(store, journals, journalTools),
    fx: new FxService(store),
    tax: new TaxSettlementService(store, journals, journalTools),
    fxRevaluation: new FxRevaluationService(store, journals, journalTools),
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
    closing: new PeriodCloseService(store, journalTools),
    aiContext: new AiContextService(store),
    textbook: new TextbookGeneratorService(
      store,
      {
        ...{ masterData, journals, trade: new TradeMasterService(store), tradeDocs },
        ...{ dimensions: new DimensionService(store), budgets: new BudgetService(store) },
      },
      { id: randomUUID },
    ),
  };
  return { services, close: () => store.close() };
}
