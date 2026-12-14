import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  AiAssistantService,
  AiBudgetDraftService,
  AiContextService,
  AiIntentService,
  AiInterpretService,
  AiSettlementSuggestService,
  BankStatementService,
  BudgetService,
  CashForecastService,
  DimensionService,
  FxService,
  JournalService,
  MasterDataService,
  PeriodCloseService,
  ReportService,
  TradeDocumentService,
  TradeMasterService,
  TradeQuoteService,
  type AiPort,
  type InterpretClock,
  type InterpretReaders,
} from "@erp/core/application";
import { InventoryCountService } from "@erp/core/application/inventory-counts";
import {
  CostingPostingService,
  FxRevaluationService,
  TaxSettlementService,
} from "@erp/core/application";
import { createSqliteStorage } from "../../src/storage/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { createApi } from "../../src/http/index.ts";
import { sha256Hex } from "./bank-statement-seed.ts";

export const aiInput = { company: "AI", month: "2026-01", prompt: "Synthetic cash revenue" };

/**
 * A migrated ledger with company AI (base `currency`, CNY at scale 2 by default) behind a real local
 * API using `port` for every AI mode. AI-17 (D1012): `clock` dates both the interpretation and the
 * quote service (status and business day) so a test can fix or count it. `readers` replaces the
 * interpretation's ledger readers, for a state real data cannot reach.
 */
export async function aiHttpFixture(
  port: AiPort,
  aiProvider?: "copilot" | "demo",
  clock?: InterpretClock,
  currency = { code: "CNY", scale: 2 },
  readers: InterpretReaders = {},
) {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-fixture-"));
  const filename = join(directory, "ledger.sqlite");
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  const store = createMasterDataStore({ filename });
  const master = new MasterDataService(store);
  await master.initialize(2026);
  await master.createCompany({
    code: "AI",
    name: "Synthetic",
    currency: currency.code,
    scale: currency.scale,
    year: 2026,
    closeMode: "annual",
  });
  const tools = clock ? { ...journalTools, now: () => clock.now() } : journalTools;
  const journals = new JournalService(store, journalTools);
  const tradeDocs = new TradeDocumentService(store, journals, journalTools);
  const cashForecast = new CashForecastService(store, journalTools);
  const bankStatement = new BankStatementService(store, journalTools, sha256Hex, journals);
  const context = new AiContextService(store, clock, {
    settlement: tradeDocs,
    action: tradeDocs,
    cashForecast,
    bankStatement,
    ...readers,
  });
  const assistant = new AiAssistantService(
    { context: context.context.bind(context), preview: journals.preview.bind(journals) },
    port,
    journalTools,
    3000,
  );
  const fx = new FxService(store);
  const tradeQuotes = new TradeQuoteService(store, tradeDocs, tools);
  const inventoryCounts = new InventoryCountService(store, journals, journalTools);
  const aiIntent = new AiIntentService(
    {
      context: context.intent.bind(context),
      journalPreview: journals.preview.bind(journals),
      invoicePreview: tradeDocs.preview.bind(tradeDocs),
      orderPreview: tradeDocs.previewOrder.bind(tradeDocs),
      quotePreview: tradeQuotes.previewQuote.bind(tradeQuotes),
      countPreview: inventoryCounts.previewDraft.bind(inventoryCounts),
      productTaxCodes: context.intentTaxCodes.bind(context),
      settlementItems: tradeDocs.openItems.bind(tradeDocs),
      settlementPreview: tradeDocs.previewSettlement.bind(tradeDocs),
      settlementCurrency: fx.currency.bind(fx),
    },
    port,
    journalTools,
    3000,
  );
  const aiInterpret = new AiInterpretService(
    { context: context.interpret.bind(context) },
    port,
    3000,
  );
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    masterData: master,
    dimensions: new DimensionService(store),
    trade: new TradeMasterService(store),
    tradeDocs,
    cashForecast,
    bankStatement,
    tradeQuotes,
    inventoryCounts,
    journals,
    assistant,
    aiIntent,
    aiInterpret,
    budgets: new BudgetService(store),
    aiBudgetDraft: new AiBudgetDraftService(
      { context: context.budgetDraft.bind(context) },
      port,
      3000,
    ),
    aiSettlementSuggest: new AiSettlementSuggestService(
      {
        context: context.settlementMatch.bind(context),
        preview: tradeDocs.previewSettlement.bind(tradeDocs),
      },
      port,
      journalTools,
      3000,
    ),
    closing: new PeriodCloseService(store, journalTools),
    // AI-12 (D893, D894): the deterministic endpoints the tax and revaluation interpretations match.
    tax: new TaxSettlementService(store, journals, journalTools),
    fxRevaluation: new FxRevaluationService(store, journals, journalTools),
    costingPosting: new CostingPostingService(store, journals, journalTools),
    // FAMA-11 (D902) AC9: the report the statements interpretation explains, read in the same check.
    reports: new ReportService(store),
    ...(aiProvider ? { aiProvider } : {}),
  });
  const base = await api.listen();
  return {
    filename,
    store,
    master,
    tradeDocs,
    inventoryCounts,
    base,
    send: (
      action: "draft" | "explain" | "intent" | "interpret" | "budget-draft" | "settlement-suggest",
      body: unknown = aiInput,
    ) =>
      fetch(`${base}/api/v1/ai/${action}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    async close() {
      await api.close();
      await store.close();
      await rm(directory, { recursive: true, force: true });
    },
  };
}

export /** A demo adapter that holds the next call open until `release()`. */
function holdable() {
  let hold = false;
  let release = () => {};
  let started = () => {};
  const adapter = new DemoAiAdapter({
    pause: () =>
      hold
        ? new Promise<void>((resolve) => {
            release = resolve;
            started();
          })
        : Promise.resolve(),
  });
  return {
    adapter,
    /** Holds the next call; resolves once it is in the slot. */
    holdNext() {
      hold = true;
      return new Promise<void>((resolve) => (started = resolve));
    },
    release() {
      hold = false;
      release();
    },
  };
}
