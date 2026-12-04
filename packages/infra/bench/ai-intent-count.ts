// AI-11 AC8 (D881): the stocktake intent end to end through the production wiring
// (`composeAiAssistant` + `executorAiReads` over the Worker): a fake adapter counts 20 stock
// products that each have 50 inventory movements; `previewDraft` reads every book on 2026-06-30.
import { join } from "node:path";
import { JournalService, TradeDocumentService, TradeMasterService } from "@erp/core/application";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { composeAiAssistant, executorAiReads } from "../src/ai-composition.ts";
import { journalTools } from "../src/storage/journals.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import {
  invoiceOnDay,
  inventorySteps,
  seedInventoryTemplate,
  stockLine,
} from "../test/support/inventory-ledger.ts";
import { configBase } from "../test/support/trade-ledger.ts";

const productCount = 20;
const movementsPerProduct = 50;
const products = Array.from({ length: productCount }, (_, index) =>
  index < 2 ? ["BOLT", "NUT"][index] : `CNT${String(index).padStart(2, "0")}`,
) as string[];
const input = { company: "DEFAULT", month: "2026-06", prompt: "月末盘点 20 个库存商品" };

/** BOLT and NUT plus 18 copies of BOLT; 50 purchase receipts in June each move all 20. */
async function seed(filename: string) {
  await seedInventoryTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    const trade = new TradeMasterService(store);
    const bolt = await trade.get("DEFAULT", "tradeProduct", "BOLT");
    if (bolt.kind !== "tradeProduct") throw new Error("AI count benchmark: missing BOLT");
    for (const code of products.slice(2))
      await trade.save({ ...configBase, kind: "tradeProduct", code, data: bolt.data });
    const journals = new JournalService(store, journalTools);
    const service = new TradeDocumentService(store, journals, journalTools);
    const { postFixed } = inventorySteps({ ledger: { filename, journals, service }, store });
    for (let n = 1; n <= movementsPerProduct; n++) {
      const day = `2026-06-${String(Math.ceil(n / 2)).padStart(2, "0")}`;
      const lines = products.map((code, index) => stockLine(`L${index + 1}`, code, "2", "1.00"));
      await postFixed(invoiceOnDay(n, day, lines));
    }
  } finally {
    await store.close();
  }
}

/** The model's answer: every product counted one short of its 100 on hand. */
const answer = JSON.stringify({
  kind: "count",
  lines: products.map((product) => ({ product, countedQuantity: "99" })),
  explanation: "bench",
});

type Sample = (run: () => Promise<void>) => Promise<{ p95Ms: number }>;

/** Seeds its own file in `directory` and samples the count intent with `sample`. */
export async function countIntentScenario(directory: string, sample: Sample) {
  const filename = join(directory, "count.sqlite");
  await seed(filename);
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  try {
    const { aiIntent } = await composeAiAssistant(
      { provider: "copilot", model: "bench-fake" },
      executorAiReads(executor.services()),
      async () => ({ complete: async () => answer }),
    );
    if (!aiIntent) throw new Error("AI count benchmark needs the intent service");
    const result = await sample(async () => {
      const result = await aiIntent.intent(input);
      if (
        result?.status !== "candidate" ||
        result.kind !== "count" ||
        result.preview.lines.length !== productCount ||
        result.preview.shortageLines !== productCount
      )
        throw new Error(`AI count benchmark returned ${JSON.stringify(result)}`);
    });
    return { ...result, products: productCount, movementsPerProduct };
  } finally {
    await executor.close();
  }
}
