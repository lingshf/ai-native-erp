// FAMA-09 (D880): the teaching-sample generator built from a test's own store, the same services as
// the Worker's construction in `src/workers/entry.ts`, for fixtures that do not serve its route.
import { randomUUID } from "node:crypto";
import {
  BudgetService,
  DimensionService,
  JournalService,
  type MasterDataService,
  TextbookGeneratorService,
  type TradeDocumentService,
  TradeMasterService,
  textbookHostOrder,
} from "@erp/core/application";
import type { TextbookHostSample } from "@erp/core/textbook";
import type { createMasterDataStore } from "../../src/storage/master-data.ts";
import { journalTools } from "../../src/storage/journals.ts";

export function textbookGenerator(
  store: ReturnType<typeof createMasterDataStore>,
  masterData: MasterDataService,
  tradeDocs: TradeDocumentService,
) {
  const journals = new JournalService(store, journalTools);
  const trade = new TradeMasterService(store);
  return new TextbookGeneratorService(
    store,
    {
      ...{ masterData, journals, trade, tradeDocs },
      ...{ dimensions: new DimensionService(store), budgets: new BudgetService(store) },
    },
    { id: randomUUID },
  );
}

/** One full generation, as `POST /api/v1/demo/textbook`: the three hosts in order; their codes. */
export async function generateAllSamples(generator: TextbookGeneratorService) {
  const codes: Partial<Record<TextbookHostSample, string>> = {};
  for (const host of textbookHostOrder) {
    const company = await generator.create(host);
    await generator.postSamples(company.code);
    codes[host] = company.code;
  }
  return codes;
}
